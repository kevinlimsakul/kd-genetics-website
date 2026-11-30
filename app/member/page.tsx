import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import MemberHeader from "@/components/MemberHeader";
import MemberApplyForm from "@/components/MemberApplyForm";

// KD member card for locals and long-stayers. Public (footer link).
export const metadata: Metadata = {
  title: { absolute: "KD Member Card | KD Genetics Koh Tao" },
  description: "Live, work or stay long on Koh Tao? Apply for the KD member card.",
  alternates: { canonical: "/member" },
};

export default function MemberPage() {
  return (
    <div className="min-h-screen bg-[#F6F4EF]">
      <Nav homeHref="/" />
      <main className="container mx-auto px-4 sm:px-6 max-w-xl pt-32 pb-24">
        <MemberHeader />
        <MemberApplyForm />
      </main>
      <Footer homeHref="/" />
    </div>
  );
}
