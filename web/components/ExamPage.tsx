"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EXAMS, examHref, type Part, setsOf, shortTitle, SKILLS, skillOf } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { examProducts, ownedProducts } from "@/lib/products";
import { ProductTile } from "./ProductTile";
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
 * An exam's home (docs/dtz.md, "one thing per page"): its name and one line, the study plan in one card, then one tile
 * per part, grouped by skill (speaking, writing, reading, listening). A tile says what is practised and how much there
 * is; it opens the part's own page. Below, what is offered for this exam (its waitlist or product).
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
        return fill(dict.exam.countSets, { n: sets.length, items: sets[0].reduce((n, s) => n + s.items.length, 0) });
      }
    }
  }

  return (
    <main>
      <TopBar title={texts.name} />
      <p className="muted">{texts.intro}</p>
      <PlanSummary exam={exam} />
      {SKILLS.map((skill) => {
        const parts = exam.parts.filter((p) => skillOf(p) === skill);
        if (!parts.length) return null;
        return (
          <section key={skill} className="exam-skill">
            <h2>{dict.exam.skills[skill]}</h2>
            <nav className="tiles">
              {parts.map((p) => (
                <Link key={p.key} href={examHref(home, exam.id, p.key)} className="tile">
                  <span className="tile-icon">{ICON[p.kind]}</span>
                  <strong>{shortTitle(texts.parts[p.key]?.title, p.key)}</strong>
                  <span className="tile-sub">{count(p)}</span>
                </Link>
              ))}
            </nav>
          </section>
        );
      })}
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
