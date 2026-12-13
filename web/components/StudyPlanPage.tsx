"use client";

import { EXAMS, examHref } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { ExamReminders } from "./ExamReminders";
import StudyPlan from "./StudyPlan";
import TopBar from "./TopBar";

/** Everything around the exam date on one page (/<edition>/exam/<exam>/plan): the week plan and the reminders by e-mail. */
export default function StudyPlanPage({ examId }: { examId: string }) {
  const { dict, home } = useI18n();
  const exam = EXAMS[examId];
  return (
    <main>
      <TopBar title={dict.plan.title} back={examHref(home, examId)} exam={examId} />
      <StudyPlan exam={exam} />
      <ExamReminders examId={examId} />
    </main>
  );
}
