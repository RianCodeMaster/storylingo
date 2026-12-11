"use client";

import Link from "next/link";
import { EXAMS, examHref, type PhotoPart } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { useExamAccess } from "./ExamAccess";
import { ExamReminders } from "./ExamReminders";
import { PhotoItem } from "./PhotoTalk";
import TopBar from "./TopBar";

/**
 * The way in for ads (/<edition>/exam/<exam>/try, docs/campagnes.md). Someone who taps an ad gives a page a few
 * seconds: no explanation and no menu here, but the exam's first free photo with one big button to start talking,
 * as in the exam room. Only after trying do they see where to go next. Any exam with a photo part has one; without
 * one this page sends to the exam's overview. It counts as starting the exam (the funnel's "exam") only once the
 * learner presses a button, not on arrival: every ad visitor arrives, the question is who begins.
 */
export default function ExamTrialPage({ examId }: { examId: string }) {
  const { edition, home } = useI18n();
  const exam = EXAMS[examId];
  const part = exam?.parts.find((p): p is PhotoPart => p.kind === "photo");
  const topic = part?.topics[0];
  if (!exam || exam.target !== edition.target || !exam.texts[edition.base]) return <main><TopBar title="404" /></main>;
  if (!part || !topic) {
    return (
      <main>
        <TopBar title={exam.texts[edition.base].name} />
        <Link className="cta" href={examHref(home, exam.id)}>→</Link>
      </main>
    );
  }
  return (
    <main>
      <TopBar title={exam.texts[edition.base].name} back={examHref(home, exam.id)} />
      <PhotoItem exam={exam} part={part} topic={topic} trial />
    </main>
  );
}

/** After the first try: what comes next (the rest of the training, free to start), the pack if it is sold, and reminders. */
export function TrialNext({ examId }: { examId: string }) {
  const { dict, home, edition } = useI18n();
  const access = useExamAccess(examId);
  const offer = access.offer;
  return (
    <>
    <section className="card nudge trial-next">
      <strong>🎉 {dict.exam.trialNext}</strong>
      <Link className="cta" href={examHref(home, examId)}>
        {dict.exam.trialNextBtn} <span className="arrow">→</span>
      </Link>
      {offer && access.ready && access.locked(offer.free_items) && offer.texts[edition.base] && (
        <p className="small muted">
          <Link href={`${home}/p/${offer.slug}`}>{offer.texts[edition.base].title}: {dict.product.seeOffer}</Link>
        </p>
      )}
    </section>
    {/* While the try is fresh: the exam date, for reminders until then (docs/herinneringen.md). */}
    <ExamReminders examId={examId} open />
    </>
  );
}
