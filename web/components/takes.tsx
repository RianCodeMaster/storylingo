"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { canListen, listenLong, type StopListening, wordsUsed } from "@/lib/listen";
import { canRecord, record, type Recording } from "@/lib/record";
import { speak, stopSpeaking } from "@/lib/speech";
import SpeechNote from "./SpeechNote";

/**
 * What every exam mode shares (PhotoExam, PlanExam; docs/dtz.md): the examiner or partner speaks, then the learner
 * takes a turn that is recorded (with a clock and, where the browser can, listening along), and afterwards the B1
 * words heard and a self-check. Recordings stay in the browser; nothing is uploaded.
 */

/** One turn of the learner. */
export interface Take {
  url: string | null; // their recording (null: no microphone)
  seconds: number;
  heard: string | null; // what the browser understood (null: it cannot listen, or the microphone was blocked)
}

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function useTakes(language: string) {
  const [seconds, setSeconds] = useState(0);
  const [listening, setListening] = useState(false); // the microphone is open for a turn
  const [noMic, setNoMic] = useState(false);
  const rec = useRef<Recording | null>(null);
  const ear = useRef<StopListening | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const urls = useRef<string[]>([]);
  const finisher = useRef<() => void>(() => {});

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

  /** Record one turn until `finish()` or `max` seconds. */
  async function take(max: number): Promise<Take> {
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
    finisher.current = finish;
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
      ear.current = listenLong(language, (text, error) => {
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
    return { url, seconds: (Date.now() - began) / 1000, heard };
  }

  /** The examiner or partner says something; resolves when the voice is done. */
  const say = (text: string) => new Promise<void>((resolve) => speak(text, language, "story", resolve));

  return { seconds, listening, noMic, take, say, finish: () => finisher.current() };
}

/** The recording clock of the current turn: a blinking dot and the time. */
export function Clock({ seconds, children }: { seconds: number; children?: React.ReactNode }) {
  return (
    <div className="exam-clock">
      <span className="rec-dot" aria-hidden /> <strong>{clock(seconds)}</strong>
      {children}
    </div>
  );
}

/** One turn afterwards: the recording to hear back and what the browser understood. */
export function TakeBack({ take }: { take: Take }) {
  const { dict } = useI18n();
  return (
    <>
      {take.url && (
        <>
          <p className="small">{dict.exam.yourRecording} ({clock(take.seconds)})</p>
          <audio controls src={take.url} className="exam-audio" />
        </>
      )}
      {take.heard !== null && (
        <>
          <p className="small muted">{dict.exam.heard}</p>
          <p className="exam-heard" dir="ltr">{take.heard || "…"}</p>
        </>
      )}
    </>
  );
}

/** Which B1 words (weil, denn …) the browser heard over all turns, with the note on how rough that is. */
export function Linkers({ takes, linkers, language }: { takes: Take[]; linkers: string[]; language: string }) {
  const { dict } = useI18n();
  const canHear = takes.some((t) => t.heard !== null);
  const used = wordsUsed(takes.map((t) => t.heard ?? "").join(" "), linkers, language);
  return (
    <>
      {canHear ? (
        <>
          <p className="small">{dict.exam.linkersUsed}</p>
          <p className="topic-chips">
            {linkers.map((w) => (
              <span key={w} className={used.includes(w) ? "exam-word used" : "exam-word"} dir="ltr">
                {used.includes(w) ? "✓ " : ""}{w}
              </span>
            ))}
          </p>
          {used.length < 2 && (
            <p className="small muted">
              {dict.exam.linkersTry} <bdi dir="ltr">{linkers.slice(0, 3).join(", ")}</bdi>
            </p>
          )}
        </>
      ) : (
        <p className="small muted">{dict.exam.noListen}</p>
      )}
      <SpeechNote />
    </>
  );
}

/** Ticks the learner sets for themselves after a turn (nothing is stored). */
export function SelfCheck({ items }: { items: { key: string; label: string }[] }) {
  const { dict } = useI18n();
  const [checked, setChecked] = useState<Set<string>>(new Set());
  return (
    <div className="card">
      <strong>{dict.exam.selfCheck}</strong>
      {items.map((c) => (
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
  );
}

/** A German sentence with a 🔊 to hear it in the reference voice. */
export function Spoken({ text, language }: { text: string; language: string }) {
  return (
    <p className="story-text" dir="ltr">
      <button className="exam-speak" onClick={() => speak(text, language)} aria-label="🔊">
        🔊
      </button>{" "}
      {text}
    </p>
  );
}
