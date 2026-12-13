"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type Exam, EXAMS, examHref, type PhotoPart, type PhotoTexts } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { formatPrice, perksOf, type Product } from "@/lib/products";
import { markDone } from "@/lib/progress";
import ActionBar from "./ActionBar";
import { useExamAccess } from "./ExamAccess";
import { ExamReminders, hasReminders } from "./ExamReminders";
import PhotoTap, { tapLines } from "./PhotoTap";
import { useCountExamStart } from "./RecordExamStart";
import Shadowing from "./Shadowing";
import TopBar from "./TopBar";

type Step = "tap" | "result" | "say" | "reminders" | "offer";

/**
 * The way in for ads (/<edition>/exam/<exam>/try, docs/campagnes.md). Someone who taps an ad gives a page a few
 * seconds: no explanation and no menu here, but the exam's first free photo and something to tap at once
 * (PhotoTap: look, listen, choose). Then one thing per screen, each with one main button and a quiet way past it:
 * the score, saying the same sentences, the reminders (not for who has them), the pack with its price (if one is
 * sold), and the training itself. Any exam with a photo part has this; without one this page sends to the exam's
 * overview. It counts as starting the exam (the funnel's "exam") only once the learner taps an answer, not on
 * arrival: every ad visitor arrives, the question is who begins.
 */
export default function ExamTrialPage({ examId }: { examId: string }) {
  const { edition, home } = useI18n();
  const exam = EXAMS[examId];
  const part = exam?.parts.find((p): p is PhotoPart => p.kind === "photo");
  if (!exam || exam.target !== edition.target || !exam.texts[edition.base]) return <main><TopBar title="404" /></main>;
  return (
    <main>
      <TopBar title={exam.texts[edition.base].name} back={examHref(home, exam.id)} />
      {part?.topics[0] ? <Trial exam={exam} part={part} /> : <Link className="cta" href={examHref(home, exam.id)}>→</Link>}
    </main>
  );
}

function Trial({ exam, part }: { exam: Exam; part: PhotoPart }) {
  const { dict, edition, fill, home } = useI18n();
  const router = useRouter();
  const access = useExamAccess(exam.id);
  const [step, setStep] = useState<Step>("tap");
  const [right, setRight] = useState(0);
  const countPractised = useCountExamStart(exam.id, `${part.key}:practised`);
  const topic = part.topics[0];
  const texts = exam.texts[edition.base].parts[part.key] as PhotoTexts;
  const offer = access.offer && access.ready && access.locked(access.offer.free_items) ? access.offer : null;

  function go(to: Step) {
    setStep(to);
    window.scrollTo(0, 0);
  }
  const toTraining = () => router.push(examHref(home, exam.id));
  const afterReminders = () => (offer ? go("offer") : toTraining());
  const afterTry = () => (hasReminders(exam.id) ? afterReminders() : go("reminders"));

  switch (step) {
    case "tap":
      return (
        <PhotoTap
          exam={exam} part={part} texts={texts} topic={topic}
          onDone={(n) => {
            setRight(n);
            go("result");
          }}
        />
      );
    case "result":
      return (
        <>
          <section className="card exam-end">
            <span aria-hidden>{right * 2 >= tapLines(topic).length ? "🎉" : "💪"}</span>
            <strong className="exam-score">{fill(dict.exam.tapResult, { n: right, total: tapLines(topic).length })}</strong>
            <p>{dict.exam.tapResultHint}</p>
          </section>
          <ActionBar>
            <button type="button" className="wizard-back" onClick={afterTry}>{dict.exam.skip}</button>
            <button type="button" className="primary action-main" onClick={() => go("say")}>🎤 {dict.exam.tapSay}</button>
          </ActionBar>
        </>
      );
    case "say":
      return (
        <Shadowing
          lines={tapLines(topic).map((l) => ({ text: l.text, start: 0, end: 0, audioUrl: null }))}
          lang={exam.target}
          onDone={() => {
            countPractised();
            markDone(exam.id, part.key, topic.key);
            afterTry();
          }}
        />
      );
    case "reminders":
      return <ExamReminders examId={exam.id} onDone={afterReminders} />;
    case "offer":
      return offer && <TrialOffer examId={exam.id} offer={offer} onFree={toTraining} />;
  }
}

/** The pack with its price, on a screen of its own. Seeing it counts in the funnel as the row "offer:try". */
function TrialOffer({ examId, offer, onFree }: { examId: string; offer: Product; onFree: () => void }) {
  const { dict, edition, home, lang } = useI18n();
  const router = useRouter();
  const countSeen = useCountExamStart(examId, "offer:try");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once per exam, not on every render of the counter
  useEffect(() => countSeen(), [examId]);
  const text = offer.texts[edition.base];
  const price = offer.prices[0];
  if (!text || !price) return null;
  return (
    <>
      <section className="card exam-end">
        <span aria-hidden>{text.icon}</span>
        <strong className="exam-score">{text.title}</strong>
        <ul className="trial-perks">{perksOf(offer, edition.base).slice(0, 3).map((p) => <li key={p}>{p}</li>)}</ul>
        <p><strong className="exam-score">{formatPrice(price, lang)}</strong> {price.interval ? "" : dict.product.once}</p>
      </section>
      <ActionBar>
        <button type="button" className="wizard-back" onClick={onFree}>{dict.exam.goOnFree}</button>
        <button type="button" className="primary action-main" onClick={() => router.push(`${home}/p/${offer.slug}`)}>
          {dict.product.seeOffer}
        </button>
      </ActionBar>
    </>
  );
}
