import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";

// Poster "welcome gift" pass (PNG 1080x1350) that visitors save to their
// photos from /hello, so they don't need to keep the page open. Same look as
// the member card. The QR opens Google Maps directions to the shop.
// Staff ring up the ฿0 item "Poster welcome gift" in Loyverse to count visits.

export const dynamic = "force-static";

const CREAM = "#F6F4EF";
const GOLD = "#C9A96E";
const INK = "#0E100C";
const dim = (a: number) => `rgba(246,244,239,${a})`;
const MAPS_URL = "https://maps.app.goo.gl/DwiYaDtvsqkoTsdS9";

// Literal paths so Vercel's file tracing only bundles these files.
const ROOT = process.cwd();
const dataUrl = (buf: Buffer, type: string) => `data:${type};base64,${buf.toString("base64")}`;

async function render() {
  const [serif, sans, sansBold, bg, logo, qr] = await Promise.all([
    readFile(join(ROOT, "assets", "fonts", "Cormorant-Garamond-wght-600.ttf")),
    readFile(join(ROOT, "assets", "fonts", "Inter-wght-400.ttf")),
    readFile(join(ROOT, "assets", "fonts", "Inter-wght-600.ttf")),
    readFile(join(ROOT, "assets", "gift-bg.jpg")),
    readFile(join(ROOT, "public", "kd-logo.png")),
    QRCode.toDataURL(MAPS_URL, { margin: 0, width: 420, color: { dark: INK, light: CREAM } }),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "70px 50px 56px",
          background: `radial-gradient(circle at 50% 0%, #3A2E1C 0%, ${INK} 62%)`,
          color: CREAM,
          fontFamily: "Inter",
        }}
      >
        <div
          style={{
            display: "flex",
            position: "relative",
            width: 980,
            height: 700,
            borderRadius: 44,
            boxShadow: "0 40px 80px rgba(0,0,0,0.55)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dataUrl(bg, "image/jpeg")} width={980} height={700} style={{ position: "absolute", top: 0, left: 0, objectFit: "cover", borderRadius: 44 }} alt="" />
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: 980,
              height: 700,
              display: "flex",
              borderRadius: 44,
              background: "linear-gradient(180deg, rgba(10,12,8,0.55) 0%, rgba(10,12,8,0.05) 30%, rgba(10,12,8,0.55) 62%, rgba(10,12,8,0.95) 100%)",
            }}
          />
          <div style={{ position: "absolute", top: 0, left: 0, width: 980, height: 700, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 50 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={dataUrl(logo, "image/png")} width={92} height={88} style={{ borderRadius: 999, background: CREAM, padding: 5 }} alt="" />
                <div style={{ display: "flex", flexDirection: "column", marginLeft: 22 }}>
                  <span style={{ fontFamily: "Cormorant", fontSize: 46, lineHeight: 1 }}>KD Genetics</span>
                  <span style={{ fontSize: 17, letterSpacing: 7, color: dim(0.8), marginTop: 8 }}>KOH TAO · FAMILY FARM</span>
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
                  color: GOLD,
                  border: `2px solid ${GOLD}`,
                  background: "rgba(10,12,8,0.45)",
                }}
              >
                GIFT PASS
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 18, letterSpacing: 8, color: GOLD }}>WELCOME TO THE FARM</span>
              <span style={{ fontFamily: "Cormorant", fontSize: 92, lineHeight: 1, marginTop: 10 }}>A welcome gift</span>
              <span style={{ fontSize: 24, color: dim(0.78), marginTop: 16 }}>Show this card at the KD counter · one per person</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", marginTop: 70, alignItems: "center" }}>
          <div style={{ display: "flex", padding: 22, borderRadius: 30, background: CREAM }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} width={260} height={260} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 50, flex: 1 }}>
            <span style={{ fontFamily: "Cormorant", fontSize: 72, lineHeight: 1 }}>Find us</span>
            <span style={{ fontSize: 30, color: dim(0.85), marginTop: 16 }}>Tanote Bay, Koh Tao</span>
            <span style={{ fontSize: 26, color: dim(0.6), marginTop: 8 }}>Open daily 10:00 – 19:00</span>
            <span style={{ fontSize: 22, fontWeight: 600, color: GOLD, marginTop: 22 }}>Scan for directions</span>
          </div>
        </div>

        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", fontSize: 20, color: dim(0.4) }}>
          <span>kdgenetics.org</span>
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
}

export async function GET() {
  const image = await render();
  const headers = new Headers(image.headers);
  headers.set("Cache-Control", "public, max-age=86400");
  return new Response(image.body, { status: 200, headers });
}
