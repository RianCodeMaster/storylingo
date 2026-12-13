"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EXAMS, examHref, type Part, partName, setsOf, SKILLS, skillOf } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { examProducts, ownedProducts } from "@/lib/products";
import { ProductTile } from "./ProductTile";
import { ExamReminders } from "./ExamReminders";
import { PlanSummary } from "./StudyPlan";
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
 * An exam's home (docs/ux.md): its name and one short line, the study plan in one card, then one tile per part in
 * two columns, in the exam's order (speaking, writing, reading, listening): a short name, the skill and how much there
 * is. A tile opens the part's own page. Below, what is offered for this exam (its waitlist or product).
 */
export default function ExamPage({ examId }: { examId: string }) {
  const { dict, edition, home, fill } = useI18n();
  const exam = EXAMS[examId];
  const texts = exam?.texts[edition.base];
  const [owned, setOwned] = useState<Set<string>>(new Set());
  useEffect(() => {
    ownedProducts().then(setOwned, () => {});
  }, []);
  if (!exam || !texts || exam.target !== edition.target) return <main><TopBar title="404" /></main>;

  /** How much a part holds, in a few words. */
  function count(part: Part): string {
    switch (part.kind) {
      case "self-intro": return dict.exam.countIntro;
      case "photo": return fill(dict.exam.countPhotos, { n: part.topics.length });
      case "plan": return fill(dict.exam.countTasks, { n: part.tasks.length });
      case "letter": return fill(dict.exam.countLetters, { n: part.tasks.length });
      default: {
        const sets = setsOf(part);
        const items = sets[0].reduce((n, s) => n + s.items.length, 0);
        return sets.length > 1 ? fill(dict.exam.countSets, { n: sets.length, items }) : fill(dict.exam.itemCount, { n: items });
      }
    }
  }

  const parts = SKILLS.flatMap((skill) => exam.parts.filter((p) => skillOf(p) === skill));
  return (
    <main className="exam-home">
      {/* No 📅 here: the plan card below already leads to the plan. */}
      <TopBar title={texts.name} />
      <p className="muted">{texts.tagline ?? texts.intro}</p>
      <PlanSummary exam={exam} />
      <ExamReminders examId={exam.id} />
      <nav className="tiles">
        {parts.map((p) => (
          <Link key={p.key} href={examHref(home, exam.id, p.key)} className="tile">
            <span className="tile-icon">{ICON[p.kind]}</span>
            <strong>{partName(texts, p.key)}</strong>
            <span className="tile-sub">
              {/* The skill, unless the name already is it ("Reading"). */}
              {partName(texts, p.key) === dict.exam.skills[skillOf(p)] ? count(p) : `${dict.exam.skills[skillOf(p)]} · ${count(p)}`}
            </span>
          </Link>
        ))}
      </nav>
      {examProducts(edition, exam.id, owned).map((p) =>
        p.status === "coming" && !owned.has(p.slug) ? (
          <Waitlist key={p.slug} product={p} />
        ) : (
          <nav key={p.slug} className="tiles">
            <ProductTile product={p} owned={owned.has(p.slug)} />
          </nav>
        ),
      )}
    </main>
  );
}
