import { NextRequest, NextResponse } from "next/server";
import { TOUR_CAPACITY, TOUR_PRICES, bookedGuestsByDate, isTourBreak, tourRef } from "@/lib/tour";
import {
  type Lang,
  type Payment,
  confirmUrl,
  parseContact,
  requestReceivedEmail,
  sendGuestEmail,
} from "@/lib/tour-messages";

// Values must match the "Package" single-select options in Airtable EXACTLY
// (incl. the em dash). The API token can't create new options, so drift here
// got every booking rejected in Aug 2026 (INVALID_MULTIPLE_CHOICE_OPTIONS).
// Since Oct 2026 a mismatch no longer loses the booking: we retry without
// Package and write it into Notes instead (see below).
const PACKAGES = {
  standard: { label: "Standard — 1,250 THB", price: TOUR_PRICES.standard },
  vip: { label: "VIP — 2,500 THB", price: TOUR_PRICES.vip },
} as const;

// Where the booking came from (QR poster, homepage, tour page). Stored in
// Notes because the Airtable "Source" select only has Website/Phone/Agent/Walk-in.
const SOURCES: Record<string, string> = {
  qr: "QR code",
  home: "Homepage",
  page: "Tour page",
};

// "How did you hear about us?" (form dropdown). Unknown values are ignored.
const HEARD: Record<string, string> = {
  google: "Google search",
  maps: "Google Maps",
  shop: "Walked past / visited the shop",
  slowdown: "Slow Down Homestay",
  stay: "Hotel, hostel or dive school",
  friend: "Friend or word of mouth",
  instagram: "Instagram",
  other: "Other",
};

export async function POST(req: NextRequest) {
  const { name, contact, date, people, package: pkg, notes, source, heard: rawHeard, payment: rawPayment, customTime: rawCustomTime, lang: rawLang } =
    await req.json();
  // Set when the guest asked for another day/time instead of a Friday slot.
  const customTime = typeof rawCustomTime === "string" ? rawCustomTime.trim().slice(0, 100) : "";
  const payment: Payment = rawPayment === "bank" ? "bank" : "shop";
  const lang: Lang = rawLang === "th" ? "th" : "en";

  const guests = Number(people);
  if (!name?.trim() || !contact?.trim() || !date || !(guests >= 1)) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }
  if (isTourBreak(String(date))) {
    return NextResponse.json({ error: "No tours on this date." }, { status: 400 });
  }

  const token = process.env.AIRTABLE_API_TOKEN;
  const baseId = process.env.AIRTABLE_TOUR_BASE_ID;
  const tableName = (process.env.AIRTABLE_TOUR_TABLE_NAME ?? "Bookings Website").trim();

  if (!token || !baseId) {
    return NextResponse.json(
      { error: "Airtable credentials not configured." },
      { status: 500 }
    );
  }

  // Re-check capacity at submit time (the form's counts can be minutes old).
  // If Airtable can't be read, accept the request; Kevin confirms by hand anyway.
  // Custom-time requests are separate private tours: no Friday capacity check.
  const booked = customTime ? null : await bookedGuestsByDate();
  if (booked) {
    const left = Math.max(0, TOUR_CAPACITY - (booked[date] ?? 0));
    if (guests > left) {
      return NextResponse.json({ error: "Not enough spots.", left }, { status: 409 });
    }
  }

  const tier = pkg === "vip" ? PACKAGES.vip : PACKAGES.standard;
  const total = tier.price * guests;
  const heard = typeof rawHeard === "string" ? HEARD[rawHeard] ?? null : null;
  const via = `${SOURCES[source] ?? SOURCES.page}${heard ? ` · heard via ${heard}` : ""}`;
  // Bank-transfer guests get a reference for the transfer note. Kept in Notes
  // ("Pay: Bank transfer · Ref ...") so the confirm link can read it back
  // without a new Airtable field.
  const ref = payment === "bank" ? tourRef(date) : null;
  const payLine = ref ? `Pay: Bank transfer · Ref ${ref}` : "Pay: At the shop";
  const timeLine = customTime ? `Time requested: ${customTime}` : null;
  const fullNotes = [`via ${via}`, heard ? `Heard about us: ${heard}` : null, timeLine, payLine, notes?.trim()].filter(Boolean).join("\n");

  const fields: Record<string, unknown> = {
    Name: name.trim(),
    Package: tier.label,
    "Tour Date": date,
    "Number of Guests": guests,
    Contact: contact.trim(),
    Status: "New",
    Source: "Website",
    "Total Amount (THB)": total,
    Notes: fullNotes,
    ...(heard ? { "Heard About Us": heard } : {}),
    "Submitted At": new Date().toISOString().slice(0, 10),
  };
  const save = (f: Record<string, unknown>) =>
    fetch(`https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableName)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ fields: f }),
    });

  let res = await save(fields);
  if (!res.ok) {
    const err = await res.text();
    console.error("Airtable error:", err);
    // Package label not (yet) an option in Airtable, e.g. after a price
    // change: save the booking anyway, package goes into Notes instead.
    if (err.includes("INVALID_MULTIPLE_CHOICE_OPTIONS")) {
      const { Package: _pkg, ...rest } = fields;
      res = await save({ ...rest, Notes: `${tier.label}\n${fullNotes}` });
      if (!res.ok) console.error("Airtable retry error:", await res.text());
    }
    if (!res.ok) {
      return NextResponse.json({ error: "Failed to save booking." }, { status: 502 });
    }
  }

  const record = await res.json().catch(() => null);
  const booking = {
    name: name.trim(),
    date,
    guests,
    tier: tier.label,
    total,
    ref,
    time: customTime || null,
  };

  // Email guests get an instant "request received" (not a confirmation:
  // Kevin confirms by hand via the link in his alert).
  const reach = parseContact(contact);
  const guestEmailed =
    reach.method === "email" &&
    (await sendGuestEmail(reach.value, requestReceivedEmail(booking, lang)));

  await sendBookingNotificationEmail({
    ...booking,
    contact: contact.trim(),
    via,
    notes: notes?.trim(),
    confirm: record?.id ? confirmUrl(req.nextUrl.origin, record.id, lang) : null,
    guestEmailed,
  });

  return NextResponse.json({ ok: true, ref, total });
}

// Instant alert to Kevin so a request never sits unseen in Airtable. Reuses
// the shop's Resend setup. Failure here never fails the booking.
async function sendBookingNotificationEmail(b: {
  name: string;
  contact: string;
  date: string;
  guests: number;
  tier: string;
  total: number;
  ref: string | null;
  time: string | null;
  via: string;
  notes?: string;
  confirm: string | null;
  guestEmailed: boolean;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ORDER_NOTIFY_EMAIL;
  const from = process.env.TOUR_NOTIFY_FROM ?? "KD Farm Tour <onboarding@resend.dev>";

  if (!apiKey || !to) {
    console.warn("[book-tour] Email alert skipped — set RESEND_API_KEY + ORDER_NOTIFY_EMAIL.");
    return;
  }

  const day = new Date(`${b.date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

  const text = [
    `New farm tour request`,
    ``,
    `  ${b.name}`,
    `  ${b.contact}`,
    ``,
    b.time
      ? `  Date     ${day} (${b.date}), ON REQUEST at: ${b.time}\n           Not a Friday slot. Agree the time with the guest before confirming.`
      : `  Date     ${day} (${b.date})`,
    `  Guests   ${b.guests}`,
    `  Package  ${b.tier}`,
    b.ref
      ? `  Total    ฿${b.total.toLocaleString()} (BANK TRANSFER, ref ${b.ref}: check Krungsri for the payment / slip on WhatsApp)`
      : `  Total    ฿${b.total.toLocaleString()} (pay at the shop)`,
    `  Via      ${b.via}`,
    b.notes ? `\nGuest note\n  ${b.notes}` : null,
    b.guestEmailed ? `\nGuest got an automatic "request received" email.` : null,
    ``,
    b.confirm
      ? `Confirm (sets Airtable to Confirmed + emails the guest, or opens WhatsApp with the confirmation ready to send):\n${b.confirm}`
      : `Confirm the date with the guest, then set Status = Confirmed in Airtable.`,
  ]
    .filter((l) => l !== null)
    .join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `Tour request${b.time ? " (CUSTOM TIME)" : ""} · ${day} · ${b.guests} pax · ${b.name}${b.ref ? ` · bank transfer ${b.ref}` : ""}`,
        text,
      }),
    });
    if (!res.ok) {
      console.error("[book-tour] Resend send failed:", await res.text());
    }
  } catch (err) {
    console.error("[book-tour] Resend send threw:", err);
  }
}
