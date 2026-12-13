"use client";

import { useState } from "react";
import { type Exam, type PersonalFollowUp, type PersonalLine, type SelfIntroPart } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { speak } from "@/lib/speech";
import SpeechNote from "./SpeechNote";
import { Clock, clock, Linkers, SelfCheck, Spoken, type Take, TakeBack, useTakes } from "./takes";
import ActionBar from "./ActionBar";

type Phase = "ready" | "talk" | "question" | "result";

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

/**
 * Exam mode for introducing yourself (DTZ Sprechen Teil 1a and 1b, docs/dtz.md): only the sheet with the keywords,
 * as in the exam. The examiner asks you to introduce yourself; you talk without your text (a clock shows the
 * minimum), then answer one A2 and one B1 follow-up question that you only hear. Afterwards: your recordings, the
 * B1 words heard, a self-check per keyword, and the model answers, filled in with your own facts.
 */
export default function SelfIntroExam({
  exam, part, lines, followups, onBack,
}: {
  exam: Exam;
  part: SelfIntroPart;
  lines: PersonalLine[];
  followups: PersonalFollowUp[];
  onBack: () => void;
}) {
  const { dict, fill } = useI18n();
  const [phase, setPhase] = useState<Phase>("ready");
  const [asked, setAsked] = useState<PersonalFollowUp[]>([]);
  const [takes, setTakes] = useState<Take[]>([]);
  const [round, setRound] = useState(0);
  const { seconds, listening, noMic, take, say, finish } = useTakes(exam.target);
  const timing = part.timing!;

  async function start() {
    const questions = [pick(followups.filter((q) => q.level === "A2")), pick(followups.filter((q) => q.level === "B1"))]
      .filter(Boolean);
    setAsked(questions);
    setTakes([]);
    setRound((r) => r + 1);
    setPhase("talk");
    if (part.task) await say(part.task);
    const all: Take[] = [await take(timing.talk_max)];
    setTakes([...all]);
    for (const q of questions) {
      setPhase("question");
      await say(q.question);
      all.push(await take(timing.answer_max));
      setTakes([...all]);
    }
    setPhase("result");
  }

  const keywords = (
    <div className="card">
      <p className="exam-keywords" dir="ltr">{part.keywords.join(" · ")}</p>
    </div>
  );

  if (phase === "result") {
    const talk = takes[0];
    return (
      <>
        <div className="card">
          <strong>{dict.exam.result}</strong>
          <p className={talk.seconds >= timing.talk_min ? "exam-verdict good" : "exam-verdict short"}>
            {talk.seconds >= timing.talk_min
              ? fill(dict.exam.longEnough, { time: clock(talk.seconds) })
              : fill(dict.exam.tooShort, { time: clock(talk.seconds), min: clock(timing.talk_min) })}
          </p>
          <Linkers takes={takes} linkers={part.linkers} language={exam.target} />
        </div>
        <div className="card">
          <strong>{dict.exam.talkIntro}</strong>
          <TakeBack take={talk} />
          <details>
            <summary className="small">{dict.exam.yourText}</summary>
            {lines.map((l) => (
              <p key={l.key} className="story-text" dir="ltr">{l.text}</p>
            ))}
          </details>
        </div>
        {asked.map((q, i) => (
          <div key={q.key} className="card">
            <p className="story-text" dir="ltr">{q.question}</p>
            <p className="small muted">{q.questionMeaning}</p>
            {takes[i + 1] && <TakeBack take={takes[i + 1]} />}
            <div className="exam-line">
              <p className="small">{dict.exam.model}</p>
              <Spoken text={q.answer} language={exam.target} />
              <p className="small muted">{q.answerMeaning}</p>
            </div>
          </div>
        ))}
        <SelfCheck
          key={round}
          items={[
            ...part.keywords.map((k) => ({ key: k, label: fill(dict.exam.saidKeyword, { keyword: k }) })),
            { key: "linked", label: fill(dict.exam.checkLinked, { words: part.linkers.slice(0, 3).join(", ") }) },
            { key: "fluent", label: dict.exam.checkFluent },
          ]}
        />
        <ActionBar>
          <button type="button" className="wizard-back" onClick={onBack}>{dict.exam.yourText}</button>
          <button type="button" className="primary action-main" onClick={() => void start()}>🔁 {dict.exam.tryAgain}</button>
        </ActionBar>
      </>
    );
  }

  const talking = phase === "talk" || phase === "question";
  const current = phase === "question" ? asked[takes.length - 1] : null;
  return (
    <>
      <p className="small">🎓 {dict.exam.examMode}</p>
      {keywords}
      {phase === "ready" && (
        <div className="card">
          <p className="muted">{dict.exam.introHint}</p>
          <SpeechNote />
        </div>
      )}
      {talking && (
        <div className="card">
          <p className="small">
            {phase === "talk" ? dict.exam.talkIntro : fill(dict.exam.questionN, { n: takes.length, total: asked.length })}
          </p>
          {listening && (
            <Clock seconds={seconds}>
              {phase === "talk" && (
                <span className={seconds >= timing.talk_min ? "small good" : "small muted"}>
                  {" "}· {fill(dict.exam.minimum, { time: clock(timing.talk_min) })}
                </span>
              )}
            </Clock>
          )}
          {noMic && <p className="small muted">{dict.exam.noMic}</p>}
        </div>
      )}
      {phase === "ready" && (
        <ActionBar>
          <button type="button" className="wizard-back" onClick={onBack}>{dict.exam.yourText}</button>
          <button type="button" className="primary action-main" onClick={() => void start()}>{dict.exam.start} →</button>
        </ActionBar>
      )}
      {talking && listening && (
        <ActionBar>
          <span />
          <button type="button" className="primary action-main" onClick={finish}>✓ {dict.exam.finished}</button>
        </ActionBar>
      )}
      {current && part.again && (
        <div className="card">
          <button onClick={() => speak(current.question, exam.target)}>🔊 {dict.exam.repeat}</button>
          <p className="small muted">{dict.exam.againHint}</p>
          <p className="story-text" dir="ltr">{part.again}</p>
        </div>
      )}
    </>
  );
}
