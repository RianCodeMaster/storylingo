"use client";

import { type ReactNode, useState } from "react";
import { type Exam, type PhotoPart, type PhotoTexts, photoUrl, type Topic } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { speak } from "@/lib/speech";
import SpeechNote from "./SpeechNote";
import { Clock, clock, Linkers, SelfCheck, Spoken, type Take, TakeBack, useTakes } from "./takes";
import ActionBar from "./ActionBar";
import { useCountExamStart } from "./RecordExamStart";

type Phase = "ready" | "talk" | "question" | "result";
type Question = Topic["questions"][number];

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

/**
 * Exam mode for a photo (DTZ Sprechen Teil 2, docs/dtz.md): as in the exam room, only the photo and the examiner's
 * voice, no text. The learner talks for a minute or two (a clock shows the minimum), then answers two questions they
 * only hear: one A2, one B1 (an opinion, a reason). Afterwards they hear themselves back, see roughly what the
 * browser understood and which B1 words (weil, denn …) came across, check themselves against the frame, and only
 * then compare with the model answer. Recording and listening: components/takes.tsx.
 */
export default function PhotoExam({
  exam, part, texts, topic, onModel, onBack, trial = false, after,
}: {
  exam: Exam;
  part: PhotoPart;
  texts: PhotoTexts;
  topic: Topic;
  onModel: () => void;
  onBack: () => void;
  /** The way in for ads (components/ExamTrial.tsx): an inviting heading and buttons, nothing else changes. */
  trial?: boolean;
  /** Shown under the result, before its buttons (what comes next, in a trial). */
  after?: ReactNode;
}) {
  const { dict, fill } = useI18n();
  const T = texts.topics[topic.key];
  const [phase, setPhase] = useState<Phase>("ready");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [takes, setTakes] = useState<Take[]>([]); // the talk first, then one per question
  const [round, setRound] = useState(0); // a new try starts a fresh self-check
  const { seconds, listening, noMic, take, say, finish } = useTakes(exam.target);
  const countStart = useCountExamStart(exam.id, part.key);
  // Reaching the result is counted too, as its own row (<part>:spoke): it tells "pressed start" from "really talked
  // to the end", so the funnel shows where people drop off (docs/campagnes.md).
  const countSpoke = useCountExamStart(exam.id, `${part.key}:spoke`);

  async function start() {
    if (trial) countStart(); // on the ads page, pressing a button is what counts as starting
    const asked = [pick(topic.questions.filter((q) => q.level === "A2")), pick(topic.questions.filter((q) => q.level === "B1"))]
      .filter(Boolean);
    setQuestions(asked);
    setTakes([]);
    setRound((r) => r + 1);
    setPhase("talk");
    await say(part.task);
    const all: Take[] = [await take(part.timing.talk_max)];
    setTakes([...all]);
    for (const q of asked) {
      setPhase("question");
      await say(q.text);
      all.push(await take(part.timing.answer_max));
      setTakes([...all]);
    }
    setPhase("result");
    countSpoke();
  }

  const talking = phase === "talk" || phase === "question";
  const current = phase === "question" ? questions[takes.length - 1] : null;
  const min = part.timing.talk_min;

  if (phase === "result") {
    const talk = takes[0];
    return (
      <>
        <div className="card">
          <strong>{dict.exam.result}</strong>
          <p className={talk.seconds >= min ? "exam-verdict good" : "exam-verdict short"}>
            {talk.seconds >= min
              ? fill(dict.exam.longEnough, { time: clock(talk.seconds) })
              : fill(dict.exam.tooShort, { time: clock(talk.seconds), min: clock(min) })}
          </p>
          <Linkers takes={takes} linkers={part.linkers} language={exam.target} />
        </div>

        {takes.map((t, i) => {
          const q = i > 0 ? questions[i - 1] : null;
          return (
            <div key={i} className="card">
              {q ? (
                <>
                  <p className="story-text" dir="ltr">{q.text}</p>
                  <p className="small muted">{T.questions[q.key]?.question}</p>
                </>
              ) : (
                <strong>{dict.exam.talkNow}</strong>
              )}
              <TakeBack take={t} />
              {q && (
                <div className="exam-line">
                  <p className="small">{dict.exam.model}</p>
                  <Spoken text={q.answer} language={exam.target} />
                  <p className="small muted">{T.questions[q.key]?.answer}</p>
                </div>
              )}
            </div>
          );
        })}

        {after}

        <SelfCheck
          key={round}
          items={[
            ...part.steps.map((s) => ({ key: s, label: texts.steps[s] })),
            { key: "linked", label: fill(dict.exam.checkLinked, { words: part.linkers.slice(0, 3).join(", ") }) },
            { key: "fluent", label: dict.exam.checkFluent },
          ]}
        />

        <ActionBar>
          <button type="button" className="wizard-back" onClick={() => void start()}>🔁 {dict.exam.tryAgain}</button>
          <button type="button" className="primary action-main" onClick={onModel}>{dict.exam.showModel}</button>
        </ActionBar>
      </>
    );
  }

  return (
    <>
      <div className="card">
        <strong>{trial ? dict.exam.trialTitle : `🎓 ${dict.exam.examMode}`}</strong>
        {/* eslint-disable-next-line @next/next/no-img-element -- a static picture from public/ */}
        <img className="exam-photo" src={photoUrl(exam, topic)} alt={T.title} />
        {phase === "ready" && (
          <>
            <p className="muted">{trial ? dict.exam.trialHint : dict.exam.examModeHint}</p>
            <SpeechNote />
          </>
        )}
        {talking && (
          <>
            <p className="small">
              {phase === "talk" ? dict.exam.talkNow : fill(dict.exam.questionN, { n: takes.length, total: questions.length })}
            </p>
            {listening && (
              <Clock seconds={seconds}>
                {phase === "talk" && (
                  <span className={seconds >= min ? "small good" : "small muted"}>
                    {" "}· {fill(dict.exam.minimum, { time: clock(min) })}
                  </span>
                )}
              </Clock>
            )}
            {phase === "talk" && listening && (
              <div className="exam-bar">
                <div style={{ width: `${Math.min(100, (seconds / part.timing.talk_max) * 100)}%` }} />
                <span style={{ left: `${(min / part.timing.talk_max) * 100}%` }} />
              </div>
            )}
            {noMic && <p className="small muted">{dict.exam.noMic}</p>}
          </>
        )}
      </div>

      {phase === "ready" && (
        <ActionBar>
          <button type="button" className="wizard-back" onClick={() => { if (trial) countStart(); onBack(); }}>{trial ? dict.exam.trialLearn : dict.exam.otherPhoto}</button>
          <button type="button" className="primary action-main" onClick={() => void start()}>
            {trial ? dict.exam.trialStart : `${dict.exam.start} →`}
          </button>
        </ActionBar>
      )}
      {talking && listening && (
        <ActionBar>
          <span />
          <button type="button" className="primary action-main" onClick={finish}>✓ {dict.exam.finished}</button>
        </ActionBar>
      )}
      {current && (
        <div className="card">
          <button onClick={() => speak(current.text, exam.target)}>🔊 {dict.exam.repeat}</button>
          <p className="small muted">{dict.exam.againHint}</p>
          <p className="story-text" dir="ltr">{part.again}</p>
        </div>
      )}
    </>
  );
}
