"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type Exam, examHref, type PhotoPart, type PhotoTexts, photoUrl, type Topic } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speech";
import ModeChoice from "./ModeChoice";
import PhotoExam from "./PhotoExam";
import Shadowing from "./Shadowing";

type Step = "start" | "exam" | "model" | "practise" | "answers" | "done";

/**
 * Exam part "talk about a photo" (DTZ Sprechen Teil 2, docs/dtz.md), in two pages. The part's page (PhotoList): the
 * intro, the frame that fits every photo (folded), and the photos to choose from. A photo's page (PhotoItem): the
 * photo and the examiner's task, then exam mode (PhotoExam: no text, clock, two questions) or learning with the model
 * answer in the frame, its meaning, practising it sentence by sentence and the examiner's questions.
 */
export function PhotoList({ exam, part }: { exam: Exam; part: PhotoPart }) {
  const { dict, edition, home } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as PhotoTexts;
  return (
    <>
      <p className="muted">{T.intro}</p>
      <Frame part={part} texts={T} />
      <h2>{dict.exam.photos}</h2>
      <div className="exam-photos">
        {part.topics.map((t) => (
          <Link key={t.key} href={examHref(home, exam.id, part.key, t.key)} className="card exam-photo-tile">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static picture from public/ */}
            <img src={photoUrl(exam, t)} alt="" loading="lazy" />
            <span>{T.topics[t.key]?.title ?? t.key}</span>
          </Link>
        ))}
      </div>
    </>
  );
}

/** The frame that fits every photo, folded: the steps in order, each with its phrases (German, and what they mean). */
function Frame({ part, texts }: { part: PhotoPart; texts: PhotoTexts }) {
  return (
    <details className="card">
      <summary>
        <strong>{texts.frame}</strong>
      </summary>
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
    </details>
  );
}

export function PhotoItem({ exam, part, topic }: { exam: Exam; part: PhotoPart; topic: Topic }) {
  const { dict, edition, home } = useI18n();
  const router = useRouter();
  const texts = exam.texts[edition.base].parts[part.key] as PhotoTexts;
  const T = texts.topics[topic.key];
  const [step, setStep] = useState<Step>("start");
  const [shown, setShown] = useState<Set<string>>(new Set()); // questions whose model answer is open
  const back = () => router.push(examHref(home, exam.id, part.key));

  useEffect(() => stopSpeaking, []);

  if (step === "practise" || step === "answers") {
    const texts_ = step === "practise" ? topic.lines.map((l) => l.text) : topic.questions.map((q) => q.answer);
    return (
      <Shadowing
        lines={texts_.map((text) => ({ text, start: 0, end: 0, audioUrl: null }))}
        lang={exam.target}
        onDone={() => setStep("done")}
      />
    );
  }
  if (step === "exam") {
    return <PhotoExam exam={exam} part={part} texts={texts} topic={topic} onModel={() => setStep("model")} onBack={back} />;
  }

  function hearAll(i = 0) {
    if (i >= topic.lines.length) return;
    speak(topic.lines[i].text, exam.target, "story", () => hearAll(i + 1));
  }

  return (
    <>
      <div className="card">
        {/* eslint-disable-next-line @next/next/no-img-element -- a static picture from public/ */}
        <img className="exam-photo" src={photoUrl(exam, topic)} alt={T.title} />
        <p className="story-text" dir="ltr">
          <button className="exam-speak" onClick={() => speak(part.task, exam.target)} aria-label={dict.exam.hearTask}>
            🔊
          </button>{" "}
          {part.task}
        </p>
        <p className="small muted">{texts.task}</p>
      </div>

      {step === "start" && <ModeChoice onExam={() => setStep("exam")} onLearn={() => setStep("model")} />}

      {(step === "model" || step === "done") && (
        <>
          {step === "done" && <p className="card nudge">🎉 {dict.exam.photoDone}</p>}
          <div className="card">
            <strong>{dict.exam.model}</strong>
            {part.steps.map((s) => (
              <div key={s} className="exam-step">
                <p className="small">{texts.steps[s]}</p>
                {topic.lines.filter((l) => l.step === s).map((l) => (
                  <div key={l.key} className="exam-line">
                    <p className="story-text" dir="ltr">{l.text}</p>
                    <p className="small muted">{T.lines[l.key]}</p>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <button className="primary" onClick={() => setStep("practise")}>
            🎤 {dict.exam.practise} <span className="arrow">→</span>
          </button>
          <button onClick={() => hearAll()}>🔊 {dict.exam.hearAll}</button>

          {topic.questions.length > 0 && (
            <div className="card">
              <strong>{dict.exam.questions}</strong>
              {topic.questions.map((q) => (
                <div key={q.key} className="exam-line">
                  <p className="story-text" dir="ltr">
                    <button className="exam-speak" onClick={() => speak(q.text, exam.target)} aria-label={dict.exam.hearTask}>
                      🔊
                    </button>{" "}
                    {q.text}
                  </p>
                  <p className="small muted">{T.questions[q.key]?.question}</p>
                  {shown.has(q.key) ? (
                    <>
                      <p className="story-text" dir="ltr">→ {q.answer}</p>
                      <p className="small muted">{T.questions[q.key]?.answer}</p>
                    </>
                  ) : (
                    <button className="small" onClick={() => setShown(new Set(shown).add(q.key))}>
                      {dict.exam.showAnswer}
                    </button>
                  )}
                </div>
              ))}
              <button onClick={() => setStep("answers")}>🎤 {dict.exam.practiseAnswers}</button>
            </div>
          )}
          <button onClick={() => setStep("exam")}>🎓 {dict.exam.examMode}</button>
        </>
      )}
    </>
  );
}
