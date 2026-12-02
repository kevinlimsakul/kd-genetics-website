import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SaveImageButton from "@/components/SaveImageButton";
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

  const img = `/member/card/${token}/image`;
  return (
    <main className="min-h-screen bg-[#0E100C] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt={`KD member card for ${m.name}`} className="w-full rounded-2xl" />
        <SaveImageButton
          src={img}
          filename="KD-Member-Card.png"
          label="Save card to my phone · บันทึกบัตรลงมือถือ"
          className="flex items-center justify-center w-full h-12 rounded-full bg-[#A9C98A] text-[#0E100C] text-sm font-semibold hover:bg-white transition-colors"
        />
        <p className="text-[11px] text-white/50 text-center font-light leading-relaxed px-4">
          Show this card at the counter. Personal, can&apos;t be combined with other discounts.
          <br />
          แสดงบัตรนี้ที่เคาน์เตอร์ ใช้ได้เฉพาะเจ้าของบัตร ใช้ร่วมกับส่วนลดอื่นไม่ได้
        </p>
      </div>
    </main>
  );
}
