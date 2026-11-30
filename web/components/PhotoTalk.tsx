"use client";

import { useEffect, useState } from "react";
import { type Exam, type PhotoPart, type PhotoTexts, photoUrl, type Topic } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speech";
import PhotoExam from "./PhotoExam";
import Shadowing from "./Shadowing";

type Step = "try" | "exam" | "model" | "practise" | "answers" | "done";

/**
 * Exam part "talk about a photo" (DTZ Sprechen Teil 2, docs/dtz.md). The learner first learns one frame that fits
 * every photo (describe, own experience, home country versus here, with phrases for each step). Per photo they
 * first try it out loud themselves, then see a model answer in that frame with its meaning, practise it sentence by
 * sentence, and answer the examiner's questions. Trying before seeing the model is the point: in the exam there is
 * no text, only the photo. Exam mode (PhotoExam) is that try as in the exam room: clock, recording, two questions.
 */
export default function PhotoTalk({ exam, part }: { exam: Exam; part: PhotoPart }) {
  const { dict, edition } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as PhotoTexts;
  const [topic, setTopic] = useState<Topic | null>(null);
  const [step, setStep] = useState<Step>("try");

  useEffect(() => stopSpeaking, []);

  function open(t: Topic | null) {
    stopSpeaking();
    setTopic(t);
    setStep("try");
  }

  if (topic && (step === "practise" || step === "answers")) {
    const texts = step === "practise" ? topic.lines.map((l) => l.text) : topic.questions.map((q) => q.answer);
    return (
      <Shadowing
        lines={texts.map((text) => ({ text, start: 0, end: 0, audioUrl: null }))}
        lang={exam.target}
        onDone={() => setStep("done")}
      />
    );
  }

  return (
    <>
      {/* In exam mode only the photo: no intro, no frame (as in the exam room). */}
      {step !== "exam" && (
        <>
          <h2>{T.title}</h2>
          <p className="muted">{T.intro}</p>
          <Frame part={part} texts={T} />
        </>
      )}

      {!topic && (
        <>
          <strong>{dict.exam.photos}</strong>
          <div className="exam-photos">
            {part.topics.map((t) => (
              <button key={t.key} className="card exam-photo-tile" onClick={() => open(t)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small static picture from public/ */}
                <img src={photoUrl(exam, t)} alt={T.topics[t.key]?.title ?? t.key} loading="lazy" />
                <span>{T.topics[t.key]?.title ?? t.key}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {topic && (
        <TopicView
          key={topic.key}
          exam={exam}
          part={part}
          texts={T}
          topic={topic}
          step={step}
          onStep={setStep}
          onBack={() => open(null)}
        />
      )}
    </>
  );
}

/** The frame that fits every photo: the steps in order, each with its phrases (German, and what they mean). */
function Frame({ part, texts }: { part: PhotoPart; texts: PhotoTexts }) {
  return (
    <div className="card">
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
    </div>
  );
}

function TopicView({
  exam, part, texts, topic, step, onStep, onBack,
}: {
  exam: Exam;
  part: PhotoPart;
  texts: PhotoTexts;
  topic: Topic;
  step: Step;
  onStep: (step: Step) => void;
  onBack: () => void;
}) {
  const { dict } = useI18n();
  const T = texts.topics[topic.key];
  const [shown, setShown] = useState<Set<string>>(new Set()); // questions whose model answer is open

  if (step === "exam") {
    return (
      <PhotoExam exam={exam} part={part} texts={texts} topic={topic} onModel={() => onStep("model")} onBack={onBack} />
    );
  }

  function hearAll(i = 0) {
    if (i >= topic.lines.length) return;
    speak(topic.lines[i].text, exam.target, "story", () => hearAll(i + 1));
  }

  return (
    <>
      <div className="card">
        <strong>{T.title}</strong>
        {/* eslint-disable-next-line @next/next/no-img-element -- a static picture from public/ */}
        <img className="exam-photo" src={photoUrl(exam, topic)} alt={T.title} />
        <p className="story-text" dir="ltr">{part.task}</p>
        <p className="small muted">{texts.task}</p>
        <button onClick={() => speak(part.task, exam.target)}>🔊 {dict.exam.hearTask}</button>
      </div>

      {step === "try" && (
        <>
          <p className="card nudge">🎤 {texts.try}</p>
          <button className="primary" onClick={() => onStep("exam")}>
            🎓 {dict.exam.examMode} <span className="arrow">→</span>
          </button>
          <button onClick={() => onStep("model")}>{dict.exam.showModel}</button>
        </>
      )}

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
          <button className="primary" onClick={() => onStep("practise")}>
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
              <button onClick={() => onStep("answers")}>🎤 {dict.exam.practiseAnswers}</button>
            </div>
          )}
        </>
      )}

      <button onClick={onBack}>← {dict.exam.otherPhoto}</button>
    </>
  );
}
