"use client";

import { EXAMS, examHref } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import StudyPlan from "./StudyPlan";
import TopBar from "./TopBar";

/** The study plan on its own page (/<edition>/exam/<exam>/plan): back goes to the exam. */
export default function StudyPlanPage({ examId }: { examId: string }) {
  const { dict, home } = useI18n();
  const exam = EXAMS[examId];
  return (
    <main>
      <TopBar title={dict.plan.title} back={examHref(home, examId)} />
      <StudyPlan exam={exam} />
    </main>
  );
}
