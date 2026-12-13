"use client";

import { narrate } from "@/lib/speech";

/** A round 🔊 button beside a phrase on a public page: plays its recording (or the browser's voice without one). */
export function Listen({ audio, text, lang, label }: { audio: string | null; text: string; lang: string; label: string }) {
  return (
    <button type="button" className="listen" aria-label={`${label}: ${text}`} onClick={() => narrate(audio, text, lang)}>
      <span aria-hidden>🔊</span>
    </button>
  );
}
