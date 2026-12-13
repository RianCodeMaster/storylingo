"use client";

import Link from "next/link";
import { useEffect } from "react";
import { EXAMS, examHref, type PhotoPart } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { formatPrice, perksOf, type Product } from "@/lib/products";
import { useExamAccess } from "./ExamAccess";
import { ExamReminders } from "./ExamReminders";
import { PhotoItem } from "./PhotoTalk";
import { useCountExamStart } from "./RecordExamStart";
import TopBar from "./TopBar";

/**
 * The way in for ads (/<edition>/exam/<exam>/try, docs/campagnes.md). Someone who taps an ad gives a page a few
 * seconds: no explanation and no menu here, but the exam's first free photo and something to tap at once
 * (PhotoTap: look, listen, choose). Speaking comes after that: most visitors left when it was the first thing asked. Any exam with a photo part has one; without
 * one this page sends to the exam's overview. It counts as starting the exam (the funnel's "exam") only once the
 * learner taps an answer, not on arrival: every ad visitor arrives, the question is who begins.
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
  const { dict, home } = useI18n();
  const access = useExamAccess(examId);
  const offer = access.offer;
  return (
    <>
    {offer && access.ready && access.locked(offer.free_items) && <TrialOffer examId={examId} offer={offer} />}
    <section className="card nudge trial-next">
      <strong>{dict.exam.trialNext}</strong>
      <Link className="cta" href={examHref(home, examId)}>
        {dict.exam.trialNextBtn} <span className="arrow">→</span>
      </Link>
    </section>
    {/* While the try is fresh: the exam date, for reminders until then (docs/herinneringen.md). */}
    <ExamReminders examId={examId} open />
    </>
  );
}

/** The pack with its price, right after the first result. Seeing it counts in the funnel as the row "offer:try". */
function TrialOffer({ examId, offer }: { examId: string; offer: Product }) {
  const { dict, edition, home, lang } = useI18n();
  const countSeen = useCountExamStart(examId, "offer:try");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once per exam, not on every render of the counter
  useEffect(() => countSeen(), [examId]);
  const text = offer.texts[edition.base];
  const price = offer.prices[0];
  if (!text || !price) return null;
  return (
    <section className="card exam-offer">
      <span className="product-icon">{text.icon}</span>
      <p><strong>{text.title}</strong> · <strong>{formatPrice(price, lang)}</strong> {price.interval ? "" : dict.product.once}</p>
      <ul className="trial-perks">{perksOf(offer, edition.base).slice(0, 3).map((p) => <li key={p}>{p}</li>)}</ul>
      <Link className="cta" href={`${home}/p/${offer.slug}`}>
        {dict.product.seeOffer} <span className="arrow">→</span>
      </Link>
    </section>
  );
}
