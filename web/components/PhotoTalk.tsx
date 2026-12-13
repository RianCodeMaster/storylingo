"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { type Exam, examHref, type PhotoPart, type PhotoTexts, photoUrl, type Topic } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { doneId, useDone } from "@/lib/progress";
import { speak, stopSpeaking } from "@/lib/speech";
import HowItWorks from "./HowItWorks";
import ActionBar from "./ActionBar";
import { StartBar, useNext } from "./ItemBars";
import PhotoExam from "./PhotoExam";
import Shadowing from "./Shadowing";
import Steps from "./Steps";
import { Spoken } from "./takes";
import { LockMark, useExamAccess } from "./ExamAccess";
import { useCountExamStart } from "./RecordExamStart";

type Step = "start" | "exam" | "model" | "practise" | "done";

/**
 * Exam part "talk about a photo" (DTZ Sprechen Teil 2, docs/dtz.md), in two pages. The part's page (PhotoList): the
 * intro, the frame that fits every photo (folded), and the photos to choose from. A photo's page (PhotoItem): the
 * photo and the examiner's task, then exam mode (PhotoExam: no text, clock, two questions) or learning with the model
 * answer in the frame, its meaning, practising it sentence by sentence and the examiner's questions.
 */
export function PhotoList({ exam, part }: { exam: Exam; part: PhotoPart }) {
  const { edition, home } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as PhotoTexts;
  const { done } = useDone(exam.id);
  const access = useExamAccess(exam.id);
  return (
    <>
      <div className="exam-photos">
        {part.topics.map((t, i) => (
          <Link key={t.key} href={examHref(home, exam.id, part.key, t.key)} className="card exam-photo-tile">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static picture from public/ */}
            <img src={photoUrl(exam, t)} alt="" loading="lazy" />
            <span>{done.has(doneId(part.key, t.key)) ? "✓ " : ""}{T.topics[t.key]?.title ?? t.key} <LockMark shown={access.locked(i)} /></span>
          </Link>
        ))}
      </div>
      <HowItWorks intro={T.intro}>
        <Frame part={part} texts={T} />
      </HowItWorks>
    </>
  );
}

/** The frame that fits every photo: the steps in order, each with its phrases (German, and what they mean). */
function Frame({ part, texts }: { part: PhotoPart; texts: PhotoTexts }) {
  return (
    <>
      <strong>{texts.frame}</strong>
      {part.steps.map((s) => (
        <div key={s} className="exam-step">
          <p className="small">{texts.steps[s]}</p>
          {part.phrases.filter((p) => p.step === s).map((p) => (
            <div key={p.key} className="exam-line">
              <p className="story-text" dir="ltr">{p.text}</p>
              <p className="small muted">{texts.phrases[p.key]}</p>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

/**
 * One photo. Start leads through it by itself: the example in steps, saying it sentence by sentence, then exam mode
 * and on to the next photo. Whoever wants can go to exam mode straight away.
 */
export function PhotoItem({ exam, part, topic }: { exam: Exam; part: PhotoPart; topic: Topic }) {
  const { dict, edition } = useI18n();
  const texts = exam.texts[edition.base].parts[part.key] as PhotoTexts;
  const T = texts.topics[topic.key];
  const [step, setStep] = useState<Step>("start");
  const [shown, setShown] = useState<Set<string>>(new Set()); // questions whose model answer is open
  const { done, mark } = useDone(exam.id);
  const next = useNext(exam, part, topic.key);
  // Practising the model sentence by sentence to the end counts as its own row (<part>:practised), like :spoke.
  const countPractised = useCountExamStart(exam.id, `${part.key}:practised`);

  useEffect(() => stopSpeaking, []);

  if (step === "practise") {
    return (
      <Shadowing
        lines={topic.lines.map((l) => ({ text: l.text, start: 0, end: 0, audioUrl: null }))}
        lang={exam.target}
        onDone={() => {
          countPractised();
          mark(part.key, topic.key);
          setStep("done");
        }}
      />
    );
  }
  if (step === "exam") {
    return (
      <PhotoExam
        exam={exam} part={part} texts={texts} topic={topic}
        onResult={() => mark(part.key, topic.key)} onNext={next}
      />
    );
  }

  const photo = (small: boolean) => (
    // eslint-disable-next-line @next/next/no-img-element -- a static picture from public/
    <img className={small ? "exam-photo exam-photo-small" : "exam-photo"} src={photoUrl(exam, topic)} alt={T.title} />
  );
  const line = (text: string, meaning: string | undefined, key: string) => (
    <div key={key} className="exam-line">
      <Spoken text={text} language={exam.target} />
      <p className="small muted">{meaning}</p>
    </div>
  );

  // Learning with the model, in steps (docs/ux.md): what I see, my experience and my country, then the examiner's
  // questions one per screen; the last step leads to practising the description sentence by sentence.
  if (step === "model") {
    // Two sentences per screen: the German is big, so more would not fit on a phone.
    const chunks = part.steps.flatMap((s) => {
      const lines = topic.lines.filter((l) => l.step === s);
      return Array.from({ length: Math.ceil(lines.length / 2) }, (_, i) => ({ step: s, lines: lines.slice(i * 2, i * 2 + 2) }));
    });
    const steps = [
      ...chunks.map((c, i) => (
        <div key={`c${i}`} className="card">
          {photo(true)}
          <p className="small">{texts.steps[c.step]}</p>
          {c.lines.map((l) => line(l.text, T.lines[l.key], l.key))}
        </div>
      )),
      ...topic.questions.map((q) => (
        <div key={q.key} className="card">
          <p className="small">{dict.exam.questions}</p>
          {line(q.text, T.questions[q.key]?.question, q.key)}
          {shown.has(q.key) ? (
            <div className="exam-line exam-you">
              <p className="small">{dict.exam.model}</p>
              {line(q.answer, T.questions[q.key]?.answer, q.key + "a")}
            </div>
          ) : (
            <button type="button" onClick={() => setShown(new Set(shown).add(q.key))}>
              {dict.exam.showAnswer}
            </button>
          )}
        </div>
      )),
    ];
    return <Steps steps={steps} doneLabel={`🎤 ${dict.exam.practise}`} onDone={() => setStep("practise")} onStep={stopSpeaking} />;
  }

  if (step === "done") {
    return (
      <>
        <p className="card exam-end"><span aria-hidden>🎉</span>{dict.exam.photoDone}</p>
        <ActionBar>
          <button type="button" className="wizard-back" onClick={next}>{dict.wizard.next}</button>
          <button type="button" className="primary action-main" onClick={() => setStep("exam")}>
            🎓 {dict.exam.examMode}
          </button>
        </ActionBar>
      </>
    );
  }

  return (
    <>
      <div className="card">
        {photo(false)}
        <p className="story-text" dir="ltr">
          <button className="exam-speak" onClick={() => speak(part.task, exam.target)} aria-label={dict.exam.hearTask}>
            🔊
          </button>{" "}
          {part.task}
        </p>
        <p className="small muted">{texts.task}</p>
      </div>
      <StartBar done={done.has(doneId(part.key, topic.key))} onExam={() => setStep("exam")} onLearn={() => setStep("model")} />
    </>
  );
}
