"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EXAMS, examHref, type Part, partName } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { examProducts, formatPrice, ownedProducts } from "@/lib/products";
import { mockHref } from "@/lib/mock";
import { itemName, nextStep, partsInOrder, progressOf, useDone } from "@/lib/progress";
import { useExamAccess } from "./ExamAccess";
import { ReminderNews } from "./ExamReminders";
import ExamRow from "./ExamRow";
import TopBar from "./TopBar";
import { Waitlist } from "./Waitlist";

const ICON: Record<Part["kind"], string> = {
  "self-intro": "👋",
  photo: "🖼️",
  plan: "🗓️",
  letter: "✉️",
  reading: "📄",
  listening: "🎧",
};

/**
 * An exam's home (docs/ux.md): one list of the parts with how far the learner is, and in it, in the edition's color,
 * the one thing to do next (lib/progress.ts nextStep): that line opens the exercise itself. The study plan, the reminders and the rest of the app are
 * behind ☰; what is sold for this exam is the last line of the list.
 */
export default function ExamPage({ examId }: { examId: string }) {
  const { dict, edition, home, lang, fill } = useI18n();
  const exam = EXAMS[examId];
  const texts = exam?.texts[edition.base];
  const [owned, setOwned] = useState<Set<string>>(new Set());
  const { done } = useDone(examId);
  const access = useExamAccess(examId);
  useEffect(() => {
    ownedProducts().then(setOwned, () => {});
  }, []);
  if (!exam || !texts || exam.target !== edition.target) return <main><TopBar title="404" /></main>;

  const next = nextStep(exam, done, access.locked);
  const nextItem = next && itemName(texts, next.part, next.item);
  const products = examProducts(edition, exam.id, owned).filter((p) => !owned.has(p.slug));
  return (
    <main className="exam-home">
      <TopBar title={texts.name} exam={exam.id} />
      <ReminderNews examId={exam.id} />
      <nav className="exam-rows">
        {partsInOrder(exam).map((p) => {
          const { done: n, total } = progressOf(p, done);
          if (next?.part.key === p.key) {
            return (
              <Link key={p.key} href={examHref(home, exam.id, p.key, next.item)} className="exam-row exam-next">
                <span className="exam-row-icon" aria-hidden>{ICON[p.kind]}</span>
                <span className="exam-row-text">
                  <strong>{partName(texts, p.key)}</strong>
                  <span className="small">{[done.size ? dict.exam.goOn : dict.exam.startHere, nextItem].filter(Boolean).join(": ")}</span>
                </span>
                <span className="arrow" aria-hidden>→</span>
              </Link>
            );
          }
          return (
            <ExamRow
              key={p.key}
              href={examHref(home, exam.id, p.key)}
              icon={ICON[p.kind]}
              title={partName(texts, p.key)}
              // Kept left to right, so Arabic reads it as "1 of 8" too.
              sub={total > 1 ? `\u2066${n} / ${total}\u2069` : undefined}
              done={n === total}
            />
          );
        })}
        {exam.mock && (
          <ExamRow
            href={mockHref(home, exam.id)}
            icon="🎓"
            title={fill(dict.mock.title, { version: exam.mock.version })}
            sub={fill(dict.mock.count, { n: exam.mock.exams.length })}
          />
        )}
        {products.filter((p) => p.status !== "coming" && p.prices[0] && p.texts[edition.base]).map((p) => (
          <ExamRow
            key={p.slug}
            href={`${home}/p/${p.slug}`}
            icon={p.texts[edition.base].icon}
            title={p.texts[edition.base].title}
            sub={`${formatPrice(p.prices[0], lang)}${p.prices[0].interval ? "" : ` ${dict.product.once}`}`}
            locked
            main={access.ready && !next} // everything free is done: this is what comes next
          />
        ))}
      </nav>
      {products.filter((p) => p.status === "coming").map((p) => <Waitlist key={p.slug} product={p} />)}
    </main>
  );
}
