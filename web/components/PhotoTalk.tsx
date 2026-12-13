"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type Exam, examHref, type PhotoPart, type PhotoTexts, photoUrl, type Topic } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speech";
import HowItWorks from "./HowItWorks";
import ActionBar from "./ActionBar";
import ModeChoice from "./ModeChoice";
import PhotoExam from "./PhotoExam";
import PhotoTap, { tapLines } from "./PhotoTap";
import Shadowing from "./Shadowing";
import Steps from "./Steps";
import { Spoken } from "./takes";
import { LockMark, useExamAccess } from "./ExamAccess";
import { TrialNext } from "./ExamTrial";
import { useCountExamStart } from "./RecordExamStart";

type Step = "tap" | "tapped" | "start" | "exam" | "model" | "practise" | "answers" | "done";

/**
 * Exam part "talk about a photo" (DTZ Sprechen Teil 2, docs/dtz.md), in two pages. The part's page (PhotoList): the
 * intro, the frame that fits every photo (folded), and the photos to choose from. A photo's page (PhotoItem): the
 * photo and the examiner's task, then exam mode (PhotoExam: no text, clock, two questions) or learning with the model
 * answer in the frame, its meaning, practising it sentence by sentence and the examiner's questions.
 */
export function PhotoList({ exam, part }: { exam: Exam; part: PhotoPart }) {
  const { dict, edition, home } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as PhotoTexts;
  const access = useExamAccess(exam.id);
  return (
    <>
      <HowItWorks intro={T.intro}>
        <Frame part={part} texts={T} />
      </HowItWorks>
      <h2>{dict.exam.photos}</h2>
      <div className="exam-photos">
        {part.topics.map((t, i) => (
          <Link key={t.key} href={examHref(home, exam.id, part.key, t.key)} className="card exam-photo-tile">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static picture from public/ */}
            <img src={photoUrl(exam, t)} alt="" loading="lazy" />
            <span>{T.topics[t.key]?.title ?? t.key} <LockMark shown={access.locked(i)} /></span>
          </Link>
        ))}
      </div>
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
 * `trial`: the way in for ads (components/ExamTrial.tsx). It opens on a few taps without a microphone (PhotoTap),
 * shows the result with what is next (the offer, reminders), and only then invites to say those same sentences out
 * loud or to try exam mode; "back" there leads to the model instead of the list of photos.
 */
export function PhotoItem({ exam, part, topic, trial = false }: { exam: Exam; part: PhotoPart; topic: Topic; trial?: boolean }) {
  const { dict, edition, fill, home } = useI18n();
  const router = useRouter();
  const texts = exam.texts[edition.base].parts[part.key] as PhotoTexts;
  const T = texts.topics[topic.key];
  const [step, setStep] = useState<Step>(trial ? "tap" : "start");
  const [right, setRight] = useState(0); // how many taps of the easy start were right
  const [shown, setShown] = useState<Set<string>>(new Set()); // questions whose model answer is open
  const back = () => router.push(examHref(home, exam.id, part.key));
  // Practising the model sentence by sentence to the end counts as its own row (<part>:practised), like :spoke.
  const countPractised = useCountExamStart(exam.id, `${part.key}:practised`);

  useEffect(() => stopSpeaking, []);

  if (step === "tap") {
    return (
      <PhotoTap
        exam={exam} part={part} texts={texts} topic={topic}
        onDone={(n) => {
          setRight(n);
          setStep("tapped");
          window.scrollTo(0, 0);
        }}
      />
    );
  }
  if (step === "tapped") {
    return (
      <>
        <section className="card">
          <strong>🎉 {fill(dict.exam.tapResult, { n: right, total: tapLines(topic).length })}</strong>
          <p>{dict.exam.tapResultHint}</p>
        </section>
        <TrialNext examId={exam.id} />
        <ActionBar>
          <button type="button" className="wizard-back" onClick={() => setStep("exam")}>🎓 {dict.exam.examMode}</button>
          <button type="button" className="primary action-main" onClick={() => setStep("practise")}>
            🎤 {dict.exam.tapSay}
          </button>
        </ActionBar>
      </>
    );
  }
  if (step === "practise" || step === "answers") {
    const texts_ = step === "practise" ? (trial ? tapLines(topic) : topic.lines).map((l) => l.text) : topic.questions.map((q) => q.answer);
    return (
      <Shadowing
        lines={texts_.map((text) => ({ text, start: 0, end: 0, audioUrl: null }))}
        lang={exam.target}
        onDone={() => {
          if (step === "practise") countPractised();
          setStep("done");
        }}
      />
    );
  }
  if (step === "exam") {
    return (
      <PhotoExam
        exam={exam} part={part} texts={texts} topic={topic} onModel={() => setStep("model")}
        onBack={trial ? () => setStep("model") : back}
        trial={trial}
        after={trial ? <TrialNext examId={exam.id} /> : undefined}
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
        {trial ? <TrialNext examId={exam.id} /> : <p className="card nudge">🎉 {dict.exam.photoDone}</p>}
        <button type="button" onClick={() => setStep("answers")}>🎤 {dict.exam.practiseAnswers}</button>
        <ActionBar>
          <button type="button" className="wizard-back" onClick={back}>
            {dict.exam.otherPhoto}
          </button>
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
      <ModeChoice onExam={() => setStep("exam")} onLearn={() => setStep("model")} />
    </>
  );
}
