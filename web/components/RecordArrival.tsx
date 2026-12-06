"use client";

import { useEffect } from "react";
import { arrival, recordVisit } from "@/lib/attribution";
import { ensureLearner } from "@/lib/supabase";

/**
 * Counts a visitor who lands somewhere else than the edition's home: the exam training (/almanya/exam/…) and the
 * public DTZ pages (/almanya/dtz/…), where ads, partner links and search results lead. Without it only the home
 * recorded a visit, so someone who came through an ad straight to the training was never counted and the ad looked
 * like it did nothing. Keeps the first touch (?utm_campaign=…) like the home does (lib/attribution.ts).
 */
export function RecordArrival({ edition, base }: { edition: string; base: string }) {
  useEffect(() => {
    const from = arrival(edition, null);
    void ensureLearner(base)
      .then((learner) => recordVisit(learner, edition, from))
      .catch(() => {});
  }, [edition, base]);
  return null;
}
