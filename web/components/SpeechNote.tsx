"use client";

import { useI18n } from "@/lib/i18n";

/**
 * What the learner should know about the browser's speech recognition, folded away until tapped: it depends on the
 * browser (Chrome or Edge work best, on an iPhone Safari), it is rough (an accent is heard less well than a German
 * voice), and the model answer's 🔊 is how it really should sound. Shown wherever the app says what it "heard".
 */
export default function SpeechNote() {
  const { dict } = useI18n();
  return (
    <details className="speech-note">
      <summary>ⓘ {dict.exam.speechNoteTitle}</summary>
      {dict.exam.speechNote.map((line) => (
        <p key={line} className="small">{line}</p>
      ))}
    </details>
  );
}
