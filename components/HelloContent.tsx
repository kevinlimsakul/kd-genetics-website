"use client";

import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import SaveImageButton from "@/components/SaveImageButton";

// Poster landing page (/hello). Reached only through the QR on KD's posters,
// so every page view here = a poster scan (Vercel Analytics).
// "Save my gift pass" saves /hello/pass (PNG) to photos via the share sheet.
// The gift is deliberately unspecified and non-cannabis ("a welcome gift",
// chosen at the counter): Thai rules restrict promoting cannabis.

const MAPS_URL = "https://maps.app.goo.gl/DwiYaDtvsqkoTsdS9";
const WHATSAPP = "https://wa.me/66988268290";
const LINE = "https://line.me/R/ti/p/%40kdgenetics";

const btn =
  "flex items-center justify-center h-12 rounded-full text-sm font-medium transition-colors";

export default function HelloContent() {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-[#F6F4EF]">
      <div className="relative h-[46vh] min-h-[300px]">
        <Image src="/papa-portrait.jpg" alt="Papa KD" fill priority className="object-cover object-[50%_30%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-[#F6F4EF]" />
        <div className="absolute top-4 right-4">
          <LanguageSwitcher />
        </div>
      </div>

      <main className="relative -mt-16 px-5 pb-16 max-w-md mx-auto space-y-5">
        <div className="text-center space-y-2">
          <p className="text-[#8A6A2F] text-[11px] font-semibold uppercase tracking-[0.3em]">{t("hello.eyebrow")}</p>
          <h1 className="font-display text-4xl text-[#1E1E1E] leading-tight">{t("hello.title")}</h1>
          <p className="text-[#6B6B6B] font-light leading-relaxed">{t("hello.sub")}</p>
        </div>

        {/* The gift */}
        <div className="rounded-3xl bg-[#243A2C] text-[#F6F4EF] p-6 text-center shadow-xl space-y-2">
          <p className="text-[#C9A96E] text-[10px] font-semibold uppercase tracking-[0.3em]">{t("hello.offer.label")}</p>
          <p className="font-display text-4xl">{t("hello.offer.title")}</p>
          <p className="text-white/75 text-sm font-light leading-relaxed">{t("hello.offer.body")}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hello/pass" alt="KD welcome gift pass" className="w-40 mx-auto rounded-xl mt-3 shadow-lg" />
          <SaveImageButton
            src="/hello/pass"
            filename="KD-Welcome-Gift.png"
            label={t("hello.pass.save")}
            className="w-full h-12 mt-3 rounded-full bg-[#C9A96E] text-[#1E1E1E] text-sm font-semibold hover:bg-white transition-colors disabled:opacity-60"
          />
          <p className="text-white/50 text-[11px] font-light">{t("hello.pass.hint")}</p>
        </div>

        {/* Getting there */}
        <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className={`${btn} bg-[#1E1E1E] text-white hover:bg-[#5A6A4F]`}>
          {t("hello.directions")}
        </a>
        <p className="text-center text-sm text-[#6B6B6B]">{t("hello.hours")}</p>
        <div className="grid grid-cols-2 gap-3">
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${btn} border border-black/10 text-[#1E1E1E] hover:border-black/30`}>
            {t("hello.whatsapp")}
          </a>
          <a href={LINE} target="_blank" rel="noopener noreferrer" className={`${btn} border border-black/10 text-[#1E1E1E] hover:border-black/30`}>
            {t("hello.line")}
          </a>
        </div>

        {/* More */}
        <div className="grid grid-cols-1 gap-3 pt-2">
          {(
            [
              ["hello.tour.title", "hello.tour.body", "hello.tour.cta", "/farm-tour"],
              ["hello.member.title", "hello.member.body", "hello.member.cta", "/member"],
            ] as const
          ).map(([title, body, cta, href]) => (
            <Link key={href} href={href} className="block bg-white rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <p className="font-display text-2xl text-[#1E1E1E]">{t(title)}</p>
              <p className="text-sm text-[#6B6B6B] font-light mt-1">{t(body)}</p>
              <p className="text-sm text-[#5A6A4F] font-medium mt-3">{t(cta)} →</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
