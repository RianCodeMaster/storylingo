"use client";

import { useEffect, useRef, useState } from "react";
import { EXAMS } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { examProducts, ownedProducts } from "@/lib/products";
import { ProductTile } from "./ProductTile";
import LetterTalk from "./LetterTalk";
import PhotoTalk from "./PhotoTalk";
import PlanTalk from "./PlanTalk";
import ReadingTalk from "./ReadingTalk";
import SelfIntro from "./SelfIntro";
import StudyPlan from "./StudyPlan";
import TopBar from "./TopBar";
import { Waitlist } from "./Waitlist";

/**
 * An exam's training (docs/dtz.md): its name and intro, then one part at a time (chosen at the top), each kind with
 * its own screen: introducing yourself (SelfIntro), talking about a photo (PhotoTalk), planning together
 * (PlanTalk), writing an e-mail (LetterTalk), reading and listening (ReadingTalk). A screen of the app, not a
 * page for search results. Below, what is offered for this exam (content/products, exams:): a waitlist while it is
 * coming, the product once it is for sale.
 */
export default function ExamPage({ examId }: { examId: string }) {
  const { edition } = useI18n();
  const exam = EXAMS[examId];
  const texts = exam?.texts[edition.base];
  const [open, setOpen] = useState(exam?.parts[0]?.key);
  const [owned, setOwned] = useState<Set<string>>(new Set());
  const tabs = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    ownedProducts().then(setOwned, () => {});
  }, []);
  if (!exam || !texts || exam.target !== edition.target) return <main><TopBar title="404" /></main>;
  const part = exam.parts.find((p) => p.key === open) ?? exam.parts[0];
  // A part's title is "Speaking – part 2: describe a photo …"; the tab shows what comes after the colon.
  const short = (key: string) => texts.parts[key]?.title.split(":").at(-1)?.trim() ?? key;
  return (
    <main>
      <TopBar title={texts.name} />
      <p className="muted">{texts.intro}</p>
      {/* The week's plan by exam date; an exam part in it opens below. */}
      <StudyPlan
        exam={exam}
        onPart={(key) => {
          setOpen(key);
          tabs.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />
      <span className="topic-chips" ref={tabs}>
        {exam.parts.map((p, i) => (
          <button key={p.key} className={p.key === part.key ? "chosen-level" : ""} onClick={() => setOpen(p.key)}>
            {i + 1}. {short(p.key)}
          </button>
        ))}
      </span>
      {part.kind === "self-intro" ? (
        <SelfIntro key={part.key} exam={exam} part={part} />
      ) : part.kind === "photo" ? (
        <PhotoTalk key={part.key} exam={exam} part={part} />
      ) : part.kind === "plan" ? (
        <PlanTalk key={part.key} exam={exam} part={part} />
      ) : part.kind === "letter" ? (
        <LetterTalk key={part.key} exam={exam} part={part} />
      ) : (
        <ReadingTalk key={part.key} exam={exam} part={part} />
      )}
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
