"use client";

import { useEffect, useRef, useState } from "react";
import { type Exam, type PhotoPart, type PhotoTexts, photoUrl, type Topic } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { canListen, listenLong, type StopListening, wordsUsed } from "@/lib/listen";
import { canRecord, record, type Recording } from "@/lib/record";
import { speak, stopSpeaking } from "@/lib/speech";
import SpeechNote from "./SpeechNote";

type Phase = "ready" | "talk" | "question" | "result";

/** One turn of the learner: the talk about the photo, or the answer to one question. */
interface Turn {
  question: Topic["questions"][number] | null; // null: the talk about the photo
  url: string | null; // their recording (null: no microphone)
  seconds: number;
  heard: string | null; // what the browser understood (null: it cannot listen)
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

/**
 * Exam mode for a photo (DTZ Sprechen Teil 2, docs/dtz.md): as in the exam room, only the photo and the examiner's
 * voice, no text. The learner talks for a minute or two (a clock shows the minimum), then answers two questions they
 * only hear: one A2, one B1 (an opinion, a reason). Afterwards they hear themselves back, see roughly what the
 * browser understood and which B1 words (weil, denn …) came across, check themselves against the frame, and only
 * then compare with the model answer. Recordings stay in the browser; nothing is uploaded.
 */
export default function PhotoExam({
  exam, part, texts, topic, onModel, onBack,
}: {
  exam: Exam;
  part: PhotoPart;
  texts: PhotoTexts;
  topic: Topic;
  onModel: () => void;
  onBack: () => void;
}) {
  const { dict, fill } = useI18n();
  const T = texts.topics[topic.key];
  const [phase, setPhase] = useState<Phase>("ready");
  const [questions, setQuestions] = useState<Topic["questions"]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [listening, setListening] = useState(false); // the microphone is open for this turn
  const [noMic, setNoMic] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const rec = useRef<Recording | null>(null);
  const ear = useRef<StopListening | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const urls = useRef<string[]>([]);

  // Leaving the screen: voice, microphone and clock off, recordings freed.
  useEffect(
    () => () => {
      stopSpeaking();
      rec.current?.stop();
      ear.current?.();
      if (tick.current) clearInterval(tick.current);
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );

  /** Record one turn (with the clock and, where the browser can, listening along) until Done or `max` seconds. */
  async function turn(question: Turn["question"], max: number): Promise<Turn> {
    const began = Date.now();
    setSeconds(0);
    setListening(true);
    tick.current = setInterval(() => setSeconds((Date.now() - began) / 1000), 250);
    let url: string | null = null;
    let heard: string | null = null;
    let stopped = () => {};
    const done = new Promise<void>((resolve) => (stopped = resolve));
    const limit = setTimeout(() => finish(), max * 1000);
    function finish() {
      clearTimeout(limit);
      rec.current?.stop();
      ear.current?.finish();
      if (!rec.current) stopped();
    }
    finishTurn.current = finish;
    try {
      if (!canRecord()) throw new Error("no recorder");
      rec.current = await record(max * 1000 + 500);
    } catch {
      rec.current = null;
      setNoMic(true);
    }
    const listened = new Promise<void>((resolve) => {
      if (!canListen()) return resolve();
      // A blocked or failing microphone: nothing to show of what was heard (rather than "heard nothing").
      ear.current = listenLong(exam.target, (text, error) => {
        heard = error ? null : text;
        resolve();
      });
    });
    if (rec.current) {
      url = await rec.current.done;
      urls.current.push(url);
      stopped();
    }
    await done;
    await listened;
    if (tick.current) clearInterval(tick.current);
    rec.current = null;
    ear.current = null;
    setListening(false);
    return { question, url, seconds: (Date.now() - began) / 1000, heard };
  }
  const finishTurn = useRef<() => void>(() => {});

  /** The examiner says something, then the learner's turn begins. */
  const say = (text: string) => new Promise<void>((resolve) => speak(text, exam.target, "story", resolve));

  async function start() {
    const asked = [pick(topic.questions.filter((q) => q.level === "A2")), pick(topic.questions.filter((q) => q.level === "B1"))]
      .filter(Boolean);
    setQuestions(asked);
    setTurns([]);
    setChecked(new Set());
    setPhase("talk");
    await say(part.task);
    const all: Turn[] = [await turn(null, part.timing.talk_max)];
    setTurns([...all]);
    for (const q of asked) {
      setPhase("question");
      await say(q.text);
      all.push(await turn(q, part.timing.answer_max));
      setTurns([...all]);
    }
    setPhase("result");
  }

  const talking = phase === "talk" || phase === "question";
  const current = phase === "question" ? questions[turns.length - 1] : null;
  const min = part.timing.talk_min;

  if (phase === "result") {
    const talk = turns[0];
    const heardAll = turns.map((t) => t.heard ?? "").join(" ");
    const used = wordsUsed(heardAll, part.linkers, exam.target);
    const canHear = turns.some((t) => t.heard !== null);
    const checks = [...part.steps.map((s) => ({ key: s, label: texts.steps[s] })),
      { key: "linked", label: dict.exam.checkLinked }, { key: "fluent", label: dict.exam.checkFluent }];
    return (
      <>
        <div className="card">
          <strong>{dict.exam.result}</strong>
          <p className={talk.seconds >= min ? "exam-verdict good" : "exam-verdict short"}>
            {talk.seconds >= min
              ? fill(dict.exam.longEnough, { time: clock(talk.seconds) })
              : fill(dict.exam.tooShort, { time: clock(talk.seconds), min: clock(min) })}
          </p>
          {canHear ? (
            <>
              <p className="small">{dict.exam.linkersUsed}</p>
              <p className="topic-chips">
                {part.linkers.map((w) => (
                  <span key={w} className={used.includes(w) ? "exam-word used" : "exam-word"} dir="ltr">
                    {used.includes(w) ? "✓ " : ""}{w}
                  </span>
                ))}
              </p>
              {used.length < 2 && (
                <p className="small muted">
                  {dict.exam.linkersTry} <bdi dir="ltr">{part.linkers.slice(0, 3).join(", ")}</bdi>
                </p>
              )}
            </>
          ) : (
            <p className="small muted">{dict.exam.noListen}</p>
          )}
          <SpeechNote />
        </div>

        {turns.map((t, i) => (
          <div key={i} className="card">
            {t.question ? (
              <>
                <p className="story-text" dir="ltr">{t.question.text}</p>
                <p className="small muted">{T.questions[t.question.key]?.question}</p>
              </>
            ) : (
              <strong>{dict.exam.talkNow}</strong>
            )}
            {t.url && (
              <>
                <p className="small">{dict.exam.yourRecording} ({clock(t.seconds)})</p>
                <audio controls src={t.url} className="exam-audio" />
              </>
            )}
            {t.heard !== null && (
              <>
                <p className="small muted">{dict.exam.heard}</p>
                <p className="exam-heard" dir="ltr">{t.heard || "…"}</p>
              </>
            )}
            {t.question && (
              <div className="exam-line">
                <p className="small">{dict.exam.model}</p>
                <p className="story-text" dir="ltr">
                  <button className="exam-speak" onClick={() => speak(t.question!.answer, exam.target)} aria-label="🔊">
                    🔊
                  </button>{" "}
                  {t.question.answer}
                </p>
                <p className="small muted">{T.questions[t.question.key]?.answer}</p>
              </div>
            )}
          </div>
        ))}

        <div className="card">
          <strong>{dict.exam.selfCheck}</strong>
          {checks.map((c) => (
            <label key={c.key} className="exam-check">
              <input
                type="checkbox"
                checked={checked.has(c.key)}
                onChange={() => {
                  const next = new Set(checked);
                  if (next.has(c.key)) next.delete(c.key);
                  else next.add(c.key);
                  setChecked(next);
                }}
              />
              <span>{c.label}</span>
            </label>
          ))}
        </div>

        <button className="primary" onClick={onModel}>
          {dict.exam.showModel} <span className="arrow">→</span>
        </button>
        <div className="row">
          <button onClick={() => void start()}>🔁 {dict.exam.tryAgain}</button>
          <button onClick={onBack}>{dict.exam.otherPhoto}</button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="card">
        <strong>🎓 {dict.exam.examMode}</strong>
        {/* eslint-disable-next-line @next/next/no-img-element -- a static picture from public/ */}
        <img className="exam-photo" src={photoUrl(exam, topic)} alt={T.title} />
        {phase === "ready" && (
          <>
            <p className="muted">{dict.exam.examModeHint}</p>
            <SpeechNote />
          </>
        )}
        {talking && (
          <>
            <p className="small">
              {phase === "talk" ? dict.exam.talkNow : fill(dict.exam.questionN, { n: turns.length, total: questions.length })}
            </p>
            {listening && (
              <div className="exam-clock">
                <span className="rec-dot" aria-hidden /> <strong>{clock(seconds)}</strong>
                {phase === "talk" && (
                  <span className={seconds >= min ? "small good" : "small muted"}>
                    {" "}· {fill(dict.exam.minimum, { time: clock(min) })}
                  </span>
                )}
              </div>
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
        <button className="primary" onClick={() => void start()}>
          {dict.exam.start} <span className="arrow">→</span>
        </button>
      )}
      {talking && listening && (
        <button className="primary" onClick={() => finishTurn.current()}>
          ✓ {dict.exam.finished}
        </button>
      )}
      {current && (
        <div className="card">
          <button onClick={() => speak(current.text, exam.target)}>🔊 {dict.exam.repeat}</button>
          <p className="small muted">{dict.exam.againHint}</p>
          <p className="story-text" dir="ltr">{part.again}</p>
        </div>
      )}
      {phase === "ready" && <button onClick={onBack}>{dict.exam.otherPhoto}</button>}
    </>
  );
}
