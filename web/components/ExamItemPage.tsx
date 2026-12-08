"use client";

import {
  EXAMS, examHref, type LetterTexts, type PhotoTexts, type PlanTexts,
} from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { LetterItem } from "./LetterTalk";
import { PhotoItem } from "./PhotoTalk";
import { PlanItem } from "./PlanTalk";
import { ReadingSetView } from "./ReadingTalk";
import { RecordExamStart } from "./RecordExamStart";
import TopBar from "./TopBar";

/**
 * One item of an exam part (/<edition>/exam/<exam>/<part>/<item>): one photo, one task, one letter or one reading or
 * listening set. Its name in the bar (back goes to the part), then only that item.
 */
export default function ExamItemPage({ examId, partKey, itemKey }: { examId: string; partKey: string; itemKey: string }) {
  const { dict, edition, home, fill } = useI18n();
  const exam = EXAMS[examId];
  const part = exam?.parts.find((p) => p.key === partKey);
  const texts = exam?.texts[edition.base];
  if (!exam || !part || !texts || exam.target !== edition.target) return <main><TopBar title="404" /></main>;
  const back = examHref(home, exam.id, part.key);
  const plan = exam.plan ? `${examHref(home, exam.id)}/plan` : undefined;
  // Every real item has this bar; it also counts the start of this part (an ad or search can land right here).
  const bar = (title: string) => (
    <>
      <RecordExamStart exam={exam.id} part={part.key} />
      <TopBar title={title} back={back} plan={plan} />
    </>
  );

  switch (part.kind) {
    case "photo": {
      const topic = part.topics.find((t) => t.key === itemKey)!;
      return <main>{bar((texts.parts[part.key] as PhotoTexts).topics[topic.key]?.title ?? topic.key)}<PhotoItem key={topic.key} exam={exam} part={part} topic={topic} /></main>;
    }
    case "plan": {
      const task = part.tasks.find((t) => t.key === itemKey)!;
      return <main>{bar((texts.parts[part.key] as PlanTexts).tasks[task.key]?.title ?? task.key)}<PlanItem key={task.key} exam={exam} part={part} task={task} /></main>;
    }
    case "letter": {
      const task = part.tasks.find((t) => t.key === itemKey)!;
      return <main>{bar((texts.parts[part.key] as LetterTexts).tasks[task.key]?.title ?? task.key)}<LetterItem key={task.key} exam={exam} part={part} task={task} /></main>;
    }
    case "reading":
    case "listening": {
      const index = Number(itemKey.replace("set-", "")) - 1;
      return <main>{bar(fill(dict.exam.setTitle, { n: index + 1 }))}<ReadingSetView key={itemKey} exam={exam} part={part} index={index} /></main>;
    }
    default:
      return <main><TopBar title="404" back={back} /></main>;
  }
}
