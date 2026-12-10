"use client";

import { useEffect } from "react";
import { recordExamStart } from "@/lib/attribution";
import { useI18n } from "@/lib/i18n";
import { ensureLearner } from "@/lib/supabase";

/** Counts a start now, from a click (the ads page counts only who really begins, components/ExamTrial.tsx). */
export function useCountExamStart(exam: string, part: string) {
  const { edition } = useI18n();
  return () => {
    void ensureLearner(edition.base)
      .then((learner) => recordExamStart(learner, edition.slug, exam, part))
      .catch(() => {});
  };
}

/** Counts that this learner opened a part of an exam (lib/attribution.ts recordExamStart), for the funnel. */
export function RecordExamStart({ exam, part }: { exam: string; part: string }) {
  const { edition } = useI18n();
  useEffect(() => {
    void ensureLearner(edition.base)
      .then((learner) => recordExamStart(learner, edition.slug, exam, part))
      .catch(() => {});
  }, [edition.slug, edition.base, exam, part]);
  return null;
}
