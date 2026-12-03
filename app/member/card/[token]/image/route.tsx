import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";
import { memberByToken, type MemberCard } from "@/lib/members";

// The KD member card as a phone-portrait PNG (1080x1350): a card with the
// farm from above (drone shot), logo, name in the brand serif, and below it
// the QR (member no = Loyverse customer code), discounts and validity.
// Shown on the card page and downloadable (?download=1). English only: the
// bundled fonts have no Thai glyphs.

export const dynamic = "force-dynamic";

const CREAM = "#F6F4EF";
const LEAF = "#A9C98A";
const INK = "#0E100C";
const dim = (a: number) => `rgba(246,244,239,${a})`;

const todayBkk = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", opts) : "";

// Literal paths (not a helper taking a variable): a dynamic path makes Vercel's
// file tracing bundle the whole project (incl. public/ videos) = 250 MB function.
const ROOT = process.cwd();
const dataUrl = (buf: Buffer, type: string) => `data:${type};base64,${buf.toString("base64")}`;

const SAMPLE: MemberCard = { name: "Anna Schmidt", status: "Approved", memberNo: "KD-0001", validUntil: "2027-11-30", since: "2026-11-30" };

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const m = token === "preview" && process.env.NODE_ENV !== "production" ? SAMPLE : await memberByToken(token);
  if (!m || m.status !== "Approved" || !m.memberNo) return new Response("Not found", { status: 404 });

  const valid = m.validUntil >= todayBkk();
  const [serif, sans, sansBold, bg, logo, qr] = await Promise.all([
    readFile(join(ROOT, "assets", "fonts", "Cormorant-Garamond-wght-600.ttf")),
    readFile(join(ROOT, "assets", "fonts", "Inter-wght-400.ttf")),
    readFile(join(ROOT, "assets", "fonts", "Inter-wght-600.ttf")),
    readFile(join(ROOT, "assets", "card-bg.jpg")),
    readFile(join(ROOT, "public", "kd-logo.png")),
    // QR = member number = Loyverse "Customer code". Staff scan it at the till
    // (Add customer to ticket → camera) and Loyverse opens the member's profile.
    QRCode.toDataURL(m.memberNo, { margin: 0, width: 520, color: { dark: INK, light: CREAM } }),
  ]);
  const nameSize = m.name.length > 22 ? 62 : m.name.length > 16 ? 74 : 88;

  const image = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "70px 50px 56px",
          background: `radial-gradient(circle at 50% 0%, #26301F 0%, ${INK} 60%)`,
          color: CREAM,
          fontFamily: "Inter",
        }}
      >
        {/* The card */}
        <div
          style={{
            display: "flex",
            position: "relative",
            width: 980,
            height: 620,
            borderRadius: 44,
            overflow: "hidden",
            boxShadow: "0 40px 80px rgba(0,0,0,0.55)",
            border: `1.5px solid ${dim(0.14)}`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dataUrl(bg, "image/jpeg")} width={980} height={620} style={{ position: "absolute", top: 0, left: 0, objectFit: "cover", borderRadius: 44 }} alt="" />
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: 980,
              height: 620,
              display: "flex",
              borderRadius: 44,
              background: "linear-gradient(180deg, rgba(10,12,8,0.55) 0%, rgba(10,12,8,0.12) 30%, rgba(10,12,8,0.62) 58%, rgba(10,12,8,0.96) 100%)",
            }}
          />
          <div style={{ position: "absolute", top: 0, left: 0, width: 980, height: 620, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 50 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={dataUrl(logo, "image/png")} width={92} height={88} style={{ borderRadius: 999, background: CREAM, padding: 5 }} alt="" />
                <div style={{ display: "flex", flexDirection: "column", marginLeft: 22 }}>
                  <span style={{ fontFamily: "Cormorant", fontSize: 46, lineHeight: 1 }}>KD Genetics</span>
                  <span style={{ fontSize: 17, letterSpacing: 7, color: dim(0.75), marginTop: 8 }}>KOH TAO · FAMILY FARM</span>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 20,
                  fontWeight: 600,
                  letterSpacing: 6,
                  padding: "12px 24px",
                  borderRadius: 999,
                  color: LEAF,
                  border: `2px solid ${LEAF}`,
                  background: "rgba(10,12,8,0.45)",
                }}
              >
                LOCAL
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 18, letterSpacing: 8, color: LEAF }}>MEMBER</span>
              <span style={{ fontFamily: "Cormorant", fontSize: nameSize, lineHeight: 1, marginTop: 10 }}>{m.name}</span>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 18 }}>
                <span style={{ fontSize: 22, color: dim(0.7) }}>Member since {fmt(m.since, { month: "long", year: "numeric" })}</span>
                <span style={{ fontSize: 18, letterSpacing: 4, color: dim(0.45) }}>{m.memberNo}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Below the card: QR + perks */}
        <div style={{ display: "flex", marginTop: 80, alignItems: "center" }}>
          <div style={{ display: "flex", padding: 22, borderRadius: 30, background: CREAM }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} width={300} height={300} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 50, flex: 1 }}>
            {/* Deliberately no per-product breakdown on the card (Daniel's call):
                the welcome message + counter explain 30% flowers / 25% hash & rosin. */}
            <span style={{ fontSize: 18, letterSpacing: 8, color: LEAF }}>MEMBER PRICING</span>
            <span style={{ fontSize: 30, color: dim(0.75), marginTop: 22 }}>Up to</span>
            <div style={{ display: "flex", alignItems: "flex-end", marginTop: 2 }}>
              <span style={{ fontFamily: "Cormorant", fontSize: 140, lineHeight: 0.9 }}>30%</span>
              <span style={{ fontSize: 34, color: dim(0.75), marginLeft: 16, marginBottom: 14 }}>off</span>
            </div>
            <span style={{ fontSize: 24, color: dim(0.55), marginTop: 40 }}>Every visit, for 12 months</span>
            <div style={{ display: "flex", alignItems: "center", marginTop: 30 }}>
              <div style={{ display: "flex", width: 14, height: 14, borderRadius: 999, background: valid ? LEAF : "#E5484D" }} />
              <span style={{ fontSize: 24, fontWeight: 600, marginLeft: 12, color: valid ? LEAF : "#E5484D" }}>
                {valid ? "Valid" : "Expired"}
              </span>
              <span style={{ fontSize: 24, color: dim(0.6), marginLeft: 10 }}>until {fmt(m.validUntil, { day: "numeric", month: "long", year: "numeric" })}</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", fontSize: 20, color: dim(0.4) }}>
          <span>Scan at the till to add to the ticket · Personal, not combinable</span>
          <span>Tanote Bay</span>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts: [
        { name: "Cormorant", data: serif, weight: 600, style: "normal" },
        { name: "Inter", data: sans, weight: 400, style: "normal" },
        { name: "Inter", data: sansBold, weight: 600, style: "normal" },
      ],
    },
  );

  const headers = new Headers(image.headers);
  headers.set("Cache-Control", "no-store");
  if (new URL(req.url).searchParams.has("download")) {
    headers.set("Content-Disposition", `attachment; filename="KD-Member-${m.memberNo}.png"`);
  }
  return new Response(image.body, { status: 200, headers });
}
