"use client";

import { useI18n } from "@/lib/i18n";

/**
 * The two ways into an exam item, as two big cards: exam mode (as in the exam room) and learning with the model.
 * The same on every item page, so the learner always knows where they are and what each button does.
 */
export default function ModeChoice({ onExam, onLearn }: { onExam: () => void; onLearn: () => void }) {
  const { dict } = useI18n();
  return (
    <div className="mode-choice">
      <button type="button" className="mode-card primary" onClick={onExam}>
        <span className="mode-icon">🎓</span>
        <strong>{dict.exam.examMode}</strong>
        <span className="small">{dict.exam.examModeSub}</span>
      </button>
      <button type="button" className="mode-card" onClick={onLearn}>
        <span className="mode-icon">📖</span>
        <strong>{dict.exam.learn}</strong>
        <span className="small">{dict.exam.learnSub}</span>
      </button>
    </div>
  );
}
