"use client";

import { useLanguage } from "@/lib/i18n";

export default function MemberHeader() {
  const { t } = useLanguage();
  return (
    <div className="text-center mb-10 space-y-4">
      <span className="text-[#5A6A4F] font-medium text-xs uppercase tracking-[0.3em]">{t("mb.eyebrow")}</span>
      <h1 className="font-display text-4xl md:text-5xl text-[#1E1E1E] leading-tight">{t("mb.title")}</h1>
      <p className="text-[#6B6B6B] font-light leading-relaxed max-w-md mx-auto">{t("mb.sub")}</p>
      <div className="max-w-md mx-auto text-left pt-4">
        <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-[#6B6B6B] mb-3">{t("mb.how.title")}</p>
        <ol className="space-y-2">
          {(["mb.how.1", "mb.how.2", "mb.how.3"] as const).map((k, i) => (
            <li key={k} className="flex gap-3 text-sm text-[#1E1E1E] font-light">
              <span className="text-[#5A6A4F] font-display">{i + 1}.</span>
              {t(k)}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
