"use client";

import { useRouter } from "next/navigation";
import { type Exam, examHref, itemsOf, type Part } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import ActionBar from "./ActionBar";
import { useExamAccess } from "./ExamAccess";

/**
 * The two bars every exam exercise shares, so the same place always does the same thing (docs/ux.md).
 *
 * StartBar, where an exercise begins: one main button. The first time that is learning with the example (which leads
 * to practising and then to exam mode by itself); once done, it is exam mode. The other way stays as the quiet one.
 */
export function StartBar({ done, onLearn, onExam }: { done: boolean; onLearn: () => void; onExam: () => void }) {
  const { dict } = useI18n();
  const exam = `🎓 ${dict.exam.examMode}`;
  return (
    <ActionBar>
      <button type="button" className="wizard-back" onClick={done ? onLearn : onExam}>{done ? dict.exam.example : exam}</button>
      <button type="button" className="primary action-main" onClick={done ? onExam : onLearn}>
        {done ? exam : dict.wizard.begin}
      </button>
    </ActionBar>
  );
}

/**
 * Where "Next" goes after an exercise: the next one of the same part, or the exam's home (which knows what comes
 * next) when this was the last one that is open.
 */
export function useNext(exam: Exam, part: Part, item?: string) {
  const { home } = useI18n();
  const router = useRouter();
  const access = useExamAccess(exam.id);
  const items = itemsOf(part);
  const n = item ? items.indexOf(item) + 1 : items.length;
  const next = n < items.length && !access.locked(n) ? items[n] : null;
  return () => router.push(next ? examHref(home, exam.id, part.key, next) : examHref(home, exam.id));
}

/** The end of an exercise: on to the next one; once more is the quiet button. */
export function DoneBar({ onAgain, onNext }: { onAgain: () => void; onNext: () => void }) {
  const { dict } = useI18n();
  return (
    <ActionBar>
      <button type="button" className="wizard-back" onClick={onAgain}>🔁 {dict.exam.again}</button>
      <button type="button" className="primary action-main" onClick={onNext}>{dict.wizard.next}</button>
    </ActionBar>
  );
}
