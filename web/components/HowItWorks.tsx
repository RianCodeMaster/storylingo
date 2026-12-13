"use client";

import { useI18n } from "@/lib/i18n";
import Fold from "./Fold";

/**
 * A part's explanation and tools, folded behind one line below the list (docs/ux.md): the part's page shows its
 * exercises at once; whoever wants to know how the exam part works, or wants the frame or phrases, taps here.
 */
export default function HowItWorks({ intro, children }: { intro: string; children?: React.ReactNode }) {
  const { dict } = useI18n();
  return (
    <Fold title={`ⓘ ${dict.exam.howItWorks}`}>
      <p className="muted">{intro}</p>
      {children}
    </Fold>
  );
}
