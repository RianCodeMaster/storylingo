"use client";

import { EXAMS } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import SelfIntro from "./SelfIntro";
import TopBar from "./TopBar";

/**
 * An exam's training (docs/dtz.md): its name and intro, then its parts. For now one part kind exists, introducing
 * yourself; every new kind gets its own screen here. A screen of the app, not a page for search results.
 */
export default function ExamPage({ examId }: { examId: string }) {
  const { edition } = useI18n();
  const exam = EXAMS[examId];
  const texts = exam?.texts[edition.base];
  if (!exam || !texts || exam.target !== edition.target) return <main><TopBar title="404" /></main>;
  return (
    <main>
      <TopBar title={texts.name} />
      <p className="muted">{texts.intro}</p>
      {exam.parts.map((part) => (part.kind === "self-intro" ? <SelfIntro key={part.key} exam={exam} part={part} /> : null))}
    </main>
  );
}
