import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { memberByToken } from "@/lib/members";

// Downloadable KD member card (PNG, phone-portrait 1080x1350) for the
// member's photo library. Same data as the card page; English only because
// the default image font has no Thai glyphs.

export const dynamic = "force-dynamic";

const todayBkk = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
const nice = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const CREAM = "#F6F4EF";
const OLIVE = "#5A6A4F";
const LEAF = "#9DBE7A";

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const m = await memberByToken(token);
  if (!m || m.status !== "Approved" || !m.memberNo) return new Response("Not found", { status: 404 });

  const valid = m.validUntil >= todayBkk();
  const qr = await QRCode.toDataURL(m.memberNo, { margin: 0, width: 420, color: { dark: "#1E1E1E", light: CREAM } });
  const logo = new URL("/kd-logo.png", req.url).toString();

  const image = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: 80,
          color: CREAM,
          background: `radial-gradient(circle at 85% 10%, #3C4A33 0%, #1E2219 45%, #111310 100%)`,
          fontFamily: "sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={110} height={105} style={{ borderRadius: 999, background: CREAM, padding: 6 }} alt="" />
            <div style={{ display: "flex", flexDirection: "column", marginLeft: 28 }}>
              <span style={{ fontSize: 46, fontWeight: 700, letterSpacing: 1 }}>KD Genetics</span>
              <span style={{ fontSize: 22, letterSpacing: 8, color: LEAF, marginTop: 6 }}>MEMBER CARD</span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 3,
              padding: "12px 26px",
              borderRadius: 999,
              background: valid ? OLIVE : "#B3261E",
            }}
          >
            {valid ? "VALID" : "EXPIRED"}
          </div>
        </div>

        {/* Name */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 90 }}>
          <span style={{ fontSize: 26, letterSpacing: 6, color: "rgba(246,244,239,0.5)" }}>LOCAL · KOH TAO</span>
          <span style={{ fontSize: m.name.length > 18 ? 72 : 92, fontWeight: 700, lineHeight: 1.05, marginTop: 14 }}>{m.name}</span>
          <span style={{ fontSize: 34, color: LEAF, marginTop: 18, letterSpacing: 4 }}>{m.memberNo}</span>
        </div>

        {/* QR + discounts */}
        <div style={{ display: "flex", marginTop: 70, alignItems: "stretch" }}>
          <div style={{ display: "flex", padding: 30, borderRadius: 36, background: CREAM }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} width={360} height={360} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", marginLeft: 40, flex: 1 }}>
            {[
              ["30%", "Flowers"],
              ["25%", "Hash & rosin"],
            ].map(([pct, what]) => (
              <div
                key={what}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  padding: "26px 32px",
                  borderRadius: 30,
                  background: "rgba(246,244,239,0.07)",
                  border: "2px solid rgba(157,190,122,0.25)",
                }}
              >
                <span style={{ fontSize: 84, fontWeight: 700, lineHeight: 1 }}>{pct}</span>
                <span style={{ fontSize: 30, color: "rgba(246,244,239,0.65)", marginTop: 8 }}>{what}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
          <div style={{ display: "flex", height: 2, background: "rgba(246,244,239,0.12)", marginBottom: 34 }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
            <span style={{ color: "rgba(246,244,239,0.55)" }}>Valid until {nice(m.validUntil)}</span>
            <span style={{ color: "rgba(246,244,239,0.55)" }}>Tanote Bay · Koh Tao</span>
          </div>
          <span style={{ fontSize: 22, color: "rgba(246,244,239,0.35)", marginTop: 16 }}>
            Personal card. Show it at the counter. Not combinable with other discounts.
          </span>
        </div>
      </div>
    ),
    { width: 1080, height: 1350 },
  );

  const headers = new Headers(image.headers);
  headers.set("Cache-Control", "no-store");
  if (new URL(req.url).searchParams.has("download")) {
    headers.set("Content-Disposition", `attachment; filename="KD-Member-${m.memberNo}.png"`);
  }
  return new Response(image.body, { status: 200, headers });
}
