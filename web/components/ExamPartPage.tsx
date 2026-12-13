"use client";

import { EXAMS, examHref, partName, setsOf } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { LetterList } from "./LetterTalk";
import { PhotoList } from "./PhotoTalk";
import { PlanList } from "./PlanTalk";
import { ReadingList, ReadingSetView } from "./ReadingTalk";
import { RecordExamStart } from "./RecordExamStart";
import SelfIntro from "./SelfIntro";
import TopBar from "./TopBar";

/**
 * One part of an exam (/<edition>/exam/<exam>/<part>): its short title in the bar (back goes to the exam), then the
 * part's own page. Introducing yourself is one page; the other parts list their items, each with its own page.
 */
export default function ExamPartPage({ examId, partKey }: { examId: string; partKey: string }) {
  const { edition, home } = useI18n();
  const exam = EXAMS[examId];
  const part = exam?.parts.find((p) => p.key === partKey);
  const texts = exam?.texts[edition.base];
  if (!exam || !part || !texts || exam.target !== edition.target) return <main><TopBar title="404" /></main>;
  return (
    <main className="exam-list">
      <RecordExamStart exam={exam.id} part={part.key} />
      <TopBar
        title={partName(texts, part.key)}
        back={examHref(home, exam.id)}
        exam={exam.id}
      />
      {part.kind === "self-intro" ? (
        <SelfIntro exam={exam} part={part} />
      ) : part.kind === "photo" ? (
        <PhotoList exam={exam} part={part} />
      ) : part.kind === "plan" ? (
        <PlanList exam={exam} part={part} />
      ) : part.kind === "letter" ? (
        <LetterList exam={exam} part={part} />
      ) : setsOf(part).length === 1 ? (
        // One set: no list of one, its sections at once.
        <ReadingSetView exam={exam} part={part} index={0} />
      ) : (
        <ReadingList exam={exam} part={part} />
      )}
    </main>
  );
}
