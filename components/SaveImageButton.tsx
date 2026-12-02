"use client";

import { useState } from "react";

// Saves an image to the phone's photos. On iPhone/Android it opens the share
// sheet ("Save Image" → Photos); a plain download link would land in Files on
// iOS, where people never find it. Desktop falls back to a normal download.

export default function SaveImageButton({
  src,
  filename,
  label,
  className,
}: {
  src: string;
  filename: string;
  label: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], filename, { type: blob.type || "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) {
      // Closing the share sheet is fine; any other failure: open the image so they can long-press it.
      if (!(e instanceof DOMException && e.name === "AbortError")) window.open(src, "_blank");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" onClick={save} disabled={busy} className={className}>
      {busy ? "…" : label}
    </button>
  );
}
