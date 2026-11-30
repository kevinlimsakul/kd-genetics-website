import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { memberByToken } from "@/lib/members";

// A member's digital KD card. The link (secret token) is sent to the member on
// WhatsApp after Kevin approves. The QR holds the member number, which is the
// Loyverse customer code, so staff can find the customer at the till.
// Bilingual on purpose: staff read Thai, members mostly English.

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { absolute: "KD Member Card" },
  robots: { index: false, follow: false },
};

const todayBkk = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
const nice = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function MemberCardPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const m = await memberByToken(token);
  if (!m || m.status === "Rejected") notFound();

  if (m.status === "Pending" || !m.memberNo) {
    return (
      <main className="min-h-screen bg-[#F6F4EF] flex items-center justify-center p-6">
        <div className="text-center space-y-3 max-w-sm">
          <h1 className="font-display text-3xl text-[#1E1E1E]">Almost there</h1>
          <p className="text-[#6B6B6B] font-light">Your application is still being checked. ใบสมัครของคุณกำลังตรวจสอบอยู่</p>
        </div>
      </main>
    );
  }

  const valid = m.validUntil >= todayBkk();
  const qr = await QRCode.toString(m.memberNo, { type: "svg", margin: 0, color: { dark: "#1E1E1E", light: "#00000000" } });

  return (
    <main className="min-h-screen bg-[#F6F4EF] flex items-center justify-center p-5">
      <div className="w-full max-w-sm space-y-4">
        <div className="rounded-3xl bg-[#1E1E1E] text-white p-7 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Image src="/kd-logo.png" alt="KD Genetics" width={44} height={44} className="rounded-full bg-white" />
              <div>
                <p className="font-display text-lg leading-tight">KD Genetics</p>
                <p className="text-[10px] uppercase tracking-[0.25em] text-white/50">Member · สมาชิก</p>
              </div>
            </div>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${valid ? "bg-[#7BA05B] text-white" : "bg-red-500 text-white"}`}
            >
              {valid ? "VALID · ใช้ได้" : "EXPIRED · หมดอายุ"}
            </span>
          </div>

          <div>
            <p className="font-display text-3xl leading-tight">{m.name}</p>
            <p className="text-white/60 text-sm mt-1 font-mono">{m.memberNo}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 flex justify-center">
            <div className="w-40 h-40" dangerouslySetInnerHTML={{ __html: qr }} />
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/[0.07] p-3">
              <p className="text-2xl font-semibold">30%</p>
              <p className="text-white/60 text-xs">Flowers · ดอก</p>
            </div>
            <div className="rounded-xl bg-white/[0.07] p-3">
              <p className="text-2xl font-semibold">25%</p>
              <p className="text-white/60 text-xs">Hash &amp; rosin · แฮช/โรซิน</p>
            </div>
          </div>

          <p className="text-xs text-white/50">
            Valid until · ใช้ได้ถึง <span className="text-white">{nice(m.validUntil)}</span>
          </p>
        </div>
        <a
          href={`/member/card/${token}/image?download=1`}
          className="flex items-center justify-center w-full h-12 rounded-full bg-[#5A6A4F] text-white text-sm font-medium hover:bg-[#1E1E1E] transition-colors"
        >
          Save card to my phone · บันทึกบัตรลงมือถือ
        </a>
        <p className="text-[11px] text-[#6B6B6B] text-center font-light leading-relaxed px-4">
          Personal card. Show it at the counter. Can&apos;t be combined with other discounts.
          <br />
          บัตรใช้ได้เฉพาะเจ้าของ แสดงที่เคาน์เตอร์ ใช้ร่วมกับส่วนลดอื่นไม่ได้
        </p>
      </div>
    </main>
  );
}
