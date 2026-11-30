import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { MEMBERS_TABLE, PROOF_FIELD, airtableEnv } from "@/lib/members";

// KD member card application from /member → Airtable "KD Members" (Pending),
// proof photo as an attachment, then an email to Kevin to approve it in the
// KD Dashboard. Photo arrives as a JPEG data URL already shrunk in the browser.

// Keep in sync with REASONS in components/MemberApplyForm.tsx.
const REASONS: Record<string, string> = {
  work: "Work on Koh Tao",
  dive: "Dive pro",
  live: "Live on Koh Tao",
  long: "Long stay (3+ months)",
  thai: "Thai resident",
  other: "Other",
};

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const todayBkk = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Bad request." }, { status: 400 });
  if (text(body.website, 100)) return NextResponse.json({ ok: true }); // honeypot

  const name = text(body.name, 120);
  const email = text(body.email, 160);
  const whatsapp = text(body.whatsapp, 30);
  const lineId = text(body.lineId, 50).replace(/^@/, "");
  const reason = REASONS[String(body.reason)];
  const photo = typeof body.photo === "string" ? body.photo : "";
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(photo);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !(whatsapp || lineId) || !reason || !m) {
    return NextResponse.json({ error: "Missing fields." }, { status: 400 });
  }
  const photoB64 = m[1];
  if (photoB64.length > 3_500_000) return NextResponse.json({ error: "Photo too large." }, { status: 413 });

  const env = airtableEnv();
  if (!env) return NextResponse.json({ error: "Not configured." }, { status: 500 });
  const auth = { Authorization: `Bearer ${env.token}`, "Content-Type": "application/json" };

  const create = await fetch(`https://api.airtable.com/v0/${env.baseId}/${MEMBERS_TABLE}`, {
    method: "POST",
    headers: auth,
    body: JSON.stringify({
      typecast: true,
      fields: {
        Name: name,
        Status: "Pending",
        Email: email,
        ...(whatsapp ? { WhatsApp: whatsapp } : {}),
        ...(lineId ? { "LINE ID": lineId } : {}),
        Reason: reason,
        Details: text(body.details, 1000),
        "Applied At": todayBkk(),
        Language: body.lang === "th" ? "Thai" : "English",
        "Card Token": randomBytes(16).toString("hex"),
      },
    }),
  });
  if (!create.ok) {
    console.error("[member] Airtable create failed:", await create.text());
    return NextResponse.json({ error: "Could not save." }, { status: 502 });
  }
  const recordId = (await create.json()).id as string;

  const upload = await fetch(
    `https://content.airtable.com/v0/${env.baseId}/${recordId}/${PROOF_FIELD}/uploadAttachment`,
    {
      method: "POST",
      headers: auth,
      body: JSON.stringify({ contentType: "image/jpeg", filename: `proof-${recordId}.jpg`, file: photoB64 }),
    },
  );
  if (!upload.ok) console.error("[member] proof upload failed:", await upload.text());

  await notifyKevin(name, reason).catch((e) => console.error("[member] email failed:", e));
  return NextResponse.json({ ok: true });
}

async function notifyKevin(name: string, reason: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ORDER_NOTIFY_EMAIL;
  if (!apiKey || !to) return;
  const from = process.env.ORDER_NOTIFY_FROM ?? "KD Genetics Orders <onboarding@resend.dev>";
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: to.split(",").map((s) => s.trim()),
      subject: `New KD member application: ${name}`,
      text: `${name} applied for a KD member card (${reason}).\n\nApprove or reject: https://kd-dashboard.vercel.app/members`,
    }),
  });
}
