"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/translations";

// KD member card application. Saved by /api/member/apply into Airtable
// "KD Members" (KD base) as Pending; Kevin approves in the KD Dashboard,
// which creates the Loyverse customer and sends the card link.
// The proof photo is shrunk in the browser (max 1600 px JPEG) so it fits
// under the server's upload limit, and is deleted after Kevin decides.

// Keep in sync with REASONS in app/api/member/apply/route.ts.
const REASONS = ["work", "dive", "live", "long", "thai", "other"] as const;

const label = "text-[10px] font-medium uppercase tracking-[0.15em] text-[#6B6B6B]";
const field =
  "w-full border border-black/10 rounded-lg px-4 py-3 text-sm bg-white focus:outline-none focus:border-[#5A6A4F] transition-colors";

async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export default function MemberApplyForm() {
  const { t, lang, setLang } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [via, setVia] = useState<"whatsapp" | "line">("whatsapp");
  const [whatsapp, setWhatsapp] = useState("");
  const [lineId, setLineId] = useState("");
  const [reason, setReason] = useState<(typeof REASONS)[number] | "">("");
  const [details, setDetails] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [honey, setHoney] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState<TranslationKey | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("lang") === "th") setLang("th");
  }, [setLang]);
  useEffect(() => {
    if (lang === "th") setVia("line");
  }, [lang]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      setPhoto(await shrink(file));
    } catch {
      setPhoto(null);
      setError("mb.error.photoRead");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo) {
      setError("mb.error.photo");
      return;
    }
    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/member/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, via, whatsapp: via === "whatsapp" ? whatsapp : "", lineId: via === "line" ? lineId : "", reason, details, photo, lang, website: honey }),
      });
      if (!res.ok) throw new Error();
      setStatus("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setStatus("error");
      setError("mb.error");
    }
  };

  if (status === "done") {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 sm:p-10 text-center space-y-4">
        <h2 className="font-display text-4xl text-[#1E1E1E]">{t("mb.thanks.title")}</h2>
        <p className="text-[#6B6B6B] font-light leading-relaxed">{t("mb.thanks.body")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl shadow-lg p-6 sm:p-10 space-y-7">
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={honey}
        onChange={(e) => setHoney(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      <div className="space-y-2">
        <label htmlFor="mb-name" className={label}>{t("mb.label.name")}</label>
        <input id="mb-name" required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </div>

      <div className="space-y-2">
        <label htmlFor="mb-email" className={label}>{t("mb.label.email")}</label>
        <input id="mb-email" type="email" required maxLength={160} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </div>

      <div className="space-y-2.5">
        <p className={label}>{t("mb.label.contact")}</p>
        <div className="grid grid-cols-2 gap-1.5">
          {(["whatsapp", "line"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVia(v)}
              aria-pressed={via === v}
              className={`h-11 rounded-lg border text-sm transition-colors ${
                via === v ? "bg-[#1E1E1E] border-[#1E1E1E] text-white" : "border-black/10 text-[#1E1E1E] hover:border-black/30"
              }`}
            >
              {v === "whatsapp" ? "WhatsApp" : "LINE"}
            </button>
          ))}
        </div>
        {via === "whatsapp" ? (
          <input key="wa" aria-label={t("mb.label.whatsapp")} type="tel" required maxLength={30} autoComplete="tel" placeholder={`${t("mb.label.whatsapp")} (+66 …)`} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={field} />
        ) : (
          <input key="line" aria-label={t("mb.label.line")} required maxLength={50} autoCapitalize="none" placeholder={t("mb.label.line")} value={lineId} onChange={(e) => setLineId(e.target.value)} className={field} />
        )}
      </div>

      <div className="space-y-2.5">
        <p className={label}>{t("mb.label.reason")}</p>
        <div className="grid grid-cols-2 gap-1.5">
          {REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              aria-pressed={reason === r}
              className={`min-h-11 px-3 py-2 rounded-lg border text-sm text-left transition-colors ${
                reason === r ? "bg-[#1E1E1E] border-[#1E1E1E] text-white" : "border-black/10 text-[#1E1E1E] hover:border-black/30"
              }`}
            >
              {t(`mb.reason.${r}` as TranslationKey)}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="mb-details" className={label}>{t("mb.label.details")}</label>
        <textarea id="mb-details" rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} className={`${field} resize-none`} />
      </div>

      <div className="space-y-2.5">
        <p className={label}>{t("mb.label.proof")}</p>
        <p className="text-xs text-[#6B6B6B] font-light leading-relaxed">{t("mb.proof.hint")}</p>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="max-h-56 rounded-lg border border-black/10" />
        )}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="h-11 px-5 rounded-full border border-[#5A6A4F]/40 text-[#5A6A4F] hover:bg-[#5A6A4F] hover:text-white text-sm font-medium transition-colors"
        >
          {photo ? t("mb.proof.change") : t("mb.proof.choose")}
        </button>
      </div>

      <label className="flex items-start gap-3 text-sm text-[#1E1E1E] font-light leading-relaxed cursor-pointer">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 accent-[#5A6A4F]" />
        <span>{t("mb.consent")}</span>
      </label>

      {error && <p className="text-xs text-red-500 text-center">{t(error)}</p>}

      <button
        type="submit"
        disabled={status === "sending" || !reason}
        className="w-full h-14 rounded-full bg-[#1E1E1E] text-white text-base font-medium hover:bg-[#5A6A4F] transition-colors disabled:opacity-60"
      >
        {status === "sending" ? t("mb.sending") : t("mb.submit")}
      </button>
      <p className="text-[11px] text-[#6B6B6B]/80 font-light text-center leading-relaxed">{t("mb.terms")}</p>
    </form>
  );
}
