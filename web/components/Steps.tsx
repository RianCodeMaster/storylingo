"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import ActionBar from "./ActionBar";

/**
 * Long content as steps (docs/ux.md): one step on the screen, a progress bar on top ("Step 2 of 5"), and Back/Next
 * in the bar at the bottom. On the last step the main button does `onDone` (practise, write, …) with its own label.
 * Each step starts at the top of the page.
 */
export default function Steps({
  steps, doneLabel, onDone, onStep, canNext, onBack,
}: {
  steps: React.ReactNode[];
  doneLabel: string;
  onDone: () => void;
  onStep?: (index: number) => void; // e.g. to stop a voice when the step changes
  onBack?: () => void; // Back on the first step (without it there is none)
  canNext?: (index: number) => boolean; // e.g. a required question still empty: Next waits
}) {
  const { dict, fill } = useI18n();
  const [at, setIndex] = useState(0);
  const index = Math.min(at, steps.length - 1); // the list can shrink (a question no longer asked)
  const last = index === steps.length - 1;

  useEffect(() => {
    window.scrollTo(0, 0);
    onStep?.(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the step changes
  }, [index]);

  return (
    <>
      {steps.length > 1 && (
        <div className="wizard-progress" aria-label={fill(dict.wizard.progress, { n: index + 1, total: steps.length })}>
          <div className="wizard-progress-bar">
            <div style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
          </div>
          <span>{fill(dict.wizard.progress, { n: index + 1, total: steps.length })}</span>
        </div>
      )}
      {steps[index]}
      <ActionBar>
        {index > 0 || onBack ? (
          <button type="button" className="wizard-back" onClick={() => (index > 0 ? setIndex(index - 1) : onBack?.())}>
            {dict.wizard.back}
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className="primary action-main"
          disabled={canNext ? !canNext(index) : false}
          onClick={() => (last ? onDone() : setIndex(index + 1))}
        >
          {last ? doneLabel : dict.wizard.next}
        </button>
      </ActionBar>
    </>
  );
}
