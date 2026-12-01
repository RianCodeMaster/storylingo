"use client";

import { useI18n } from "@/lib/i18n";

/**
 * A part's explanation and tools, folded behind one line (docs/ux.md, "explanation short"): the part's page shows
 * its choice at once; whoever wants to know how the exam part works, or wants the frame or phrases, taps here.
 */
export default function HowItWorks({ intro, children }: { intro: string; children?: React.ReactNode }) {
  const { dict } = useI18n();
  return (
    <details className="card how-it-works">
      <summary>ⓘ {dict.exam.howItWorks}</summary>
      <p className="muted">{intro}</p>
      {children}
    </details>
  );
}
