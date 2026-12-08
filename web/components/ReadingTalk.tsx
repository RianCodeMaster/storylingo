"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  type Exam, examHref, letter, type ReadingItem, type ReadingPart, type ReadingSection, type ReadingTexts, setsOf,
} from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { scriptLines, speakScript, stopSpeaking } from "@/lib/speech";
import HowItWorks from "./HowItWorks";
import { clock } from "./takes";
import ActionBar from "./ActionBar";
import { LockMark, useExamAccess } from "./ExamAccess";

type Mode = { kind: "list" } | { kind: "section"; section: ReadingSection } | { kind: "mock" };

/**
 * Exam part "reading" (DTZ Lesen) or "listening" (DTZ Hören), docs/dtz.md, in two pages. The part's page
 * (ReadingList): the intro and its sets, each a full exam. A set's page (ReadingSetView): the mock exam against the
 * clock, or one section at a time. Either way the learner answers first and checks afterwards; then every item shows
 * the right answer and why, in their own language. In listening the texts are spoken by the browser voice (each
 * speaker their own voice) and shown only after checking; in the mock exam each plays once, as in the exam.
 */
export function ReadingList({ exam, part }: { exam: Exam; part: ReadingPart }) {
  const { dict, edition, home, fill } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as ReadingTexts;
  const sets = setsOf(part);
  const access = useExamAccess(exam.id);
  return (
    <>
      <HowItWorks intro={T.intro} />
      <nav className="tiles exam-tasks">
        {sets.map((group, i) => (
          <Link key={i} href={examHref(home, exam.id, part.key, `set-${i + 1}`)} className="tile">
            <span className="tile-icon">{part.kind === "listening" ? "🎧" : "📄"}</span>
            <strong>{fill(dict.exam.setTitle, { n: i + 1 })} <LockMark shown={access.locked(i)} /></strong>
            <span className="tile-sub">
              {fill(dict.exam.itemCount, { n: group.reduce((n, s) => n + s.items.length, 0) })} · {part.timing.minutes} min
            </span>
          </Link>
        ))}
      </nav>
    </>
  );
}

/** One set: its mock exam, or one of its sections to practise (on this page, one at a time). */
export function ReadingSetView({ exam, part, index }: { exam: Exam; part: ReadingPart; index: number }) {
  const { dict, edition, fill } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as ReadingTexts;
  const [mode, setMode] = useState<Mode>({ kind: "list" });
  const group = setsOf(part)[index];

  if (mode.kind !== "list") {
    const sections = mode.kind === "mock" ? group : [mode.section];
    return (
      <ReadingSet
        key={mode.kind === "mock" ? "mock" : mode.section.key}
        exam={exam}
        part={part}
        texts={T}
        sections={sections}
        group={group}
        minutes={mode.kind === "mock" ? part.timing.minutes : null}
        onBack={() => setMode({ kind: "list" })}
      />
    );
  }

  return (
    <>
      <button type="button" className="mode-card primary" onClick={() => setMode({ kind: "mock" })}>
        <span className="mode-icon">🎓</span>
        <strong>{fill(part.kind === "listening" ? dict.exam.mockListening : dict.exam.mockReading, { minutes: part.timing.minutes })}</strong>
        <span className="small">{dict.exam.examModeSub}</span>
      </button>
      <h2>{dict.exam.chooseSection}</h2>
      <nav className="tiles">
        {group.map((s, i) => (
          <button key={s.key} className="tile" onClick={() => setMode({ kind: "section", section: s })}>
            <span className="tile-icon">{part.kind === "listening" ? "🎧" : "📄"}</span>
            <strong>
              {fill(dict.exam.sectionN, { n: i + 1 })}: {T.sections[s.key]?.title}
            </strong>
            <span className="tile-sub">{fill(dict.exam.itemCount, { n: s.items.length })}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

/** Some sections answered and checked together: one section to practise, or all of them as a mock exam. */
function ReadingSet({
  exam, part, texts, sections, group, minutes, onBack,
}: {
  exam: Exam;
  part: ReadingPart;
  texts: ReadingTexts;
  sections: ReadingSection[];
  group: ReadingSection[]; // the whole set these sections belong to (for numbering and the score guide)
  minutes: number | null; // a mock exam's time; null: no clock
  onBack: () => void;
}) {
  const { dict, fill } = useI18n();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [played, setPlayed] = useState<Set<string>>(new Set()); // listening: texts heard (once in the mock exam)
  const [playing, setPlaying] = useState<string | null>(null);
  const listening = part.kind === "listening";
  const items = sections.flatMap((s) => s.items);

  useEffect(() => stopSpeaking, []);

  function play(id: string, script: string) {
    setPlayed((p) => new Set(p).add(id));
    setPlaying(id);
    speakScript(script, exam.target, () => setPlaying((now) => (now === id ? null : now)));
  }
  const right = items.filter((i) => answers[i.key] === i.answer).length;
  const open = items.filter((i) => !answers[i.key]).length;

  // The mock exam's clock runs until checking.
  useEffect(() => {
    if (minutes === null || checked) return;
    const began = Date.now() - seconds * 1000;
    const tick = setInterval(() => setSeconds((Date.now() - began) / 1000), 1000);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restarts only when the mock exam resumes
  }, [minutes, checked]);

  function again() {
    stopSpeaking();
    setAnswers({});
    setChecked(false);
    setSeconds(0);
    setPlayed(new Set());
    setPlaying(null);
    window.scrollTo(0, 0);
  }

  const left = minutes !== null ? minutes * 60 - seconds : null;
  const full = sections.length === group.length;

  return (
    <>
      {minutes !== null && !checked && left !== null && (
        <p className={left < 0 ? "exam-timer error" : "exam-timer"}>⏱ {fill(dict.exam.timeLeft, { time: clock(Math.abs(left)) })}</p>
      )}
      {checked && (
        <Score right={right} total={items.length} guide={full ? part.score : null} />
      )}
      {sections.map((section) => {
        const S = texts.sections[section.key];
        const number = group.indexOf(section) + 1;
        const loose = section.items.filter((i) => !i.text);
        return (
          <section key={section.key} className="exam-reading">
            <h3>
              {fill(dict.exam.sectionN, { n: number })}: {S?.title}
            </h3>
            <details className="exam-instruction">
              <summary className="story-text" dir="ltr">{section.instruction}</summary>
              <p className="small muted">{S?.instruction}</p>
            </details>
            {section.texts.map((t) => (
              <div key={t.key}>
                {listening ? (
                  <Player
                    id={`${section.key}/${t.key}`}
                    script={t.body}
                    once={minutes !== null}
                    played={played.has(`${section.key}/${t.key}`)}
                    playing={playing === `${section.key}/${t.key}`}
                    checked={checked}
                    onPlay={play}
                  />
                ) : (
                  <div className="card exam-text" dir="ltr" lang={exam.target}>
                    {section.items.some((i) => i.type === "match") && <span className="exam-point">{t.key}</span>}
                    {t.title && <strong>{t.title}</strong>}
                    <p>{t.body}</p>
                  </div>
                )}
                {section.items.filter((i) => i.text === t.key).map((item) => (
                  <Item key={item.key} item={item} section={section} part={part} texts={S?.items ?? {}}
                    value={answers[item.key]} checked={checked}
                    onChange={(v) => setAnswers((a) => ({ ...a, [item.key]: v }))} />
                ))}
              </div>
            ))}
            {loose.map((item) => (
              <Item key={item.key} item={item} section={section} part={part} texts={S?.items ?? {}}
                value={answers[item.key]} checked={checked}
                onChange={(v) => setAnswers((a) => ({ ...a, [item.key]: v }))} />
            ))}
          </section>
        );
      })}

      {!checked && open > 0 && <p className="small muted">{fill(dict.exam.open, { n: open })}</p>}
      <ActionBar>
        <button type="button" className="wizard-back" onClick={onBack}>{dict.exam.otherSection}</button>
        {!checked ? (
          <button type="button" className="primary action-main" onClick={() => { setChecked(true); window.scrollTo(0, 0); }}>
            {dict.exam.checkAnswers}
          </button>
        ) : (
          <button type="button" className="primary action-main" onClick={again}>🔁 {dict.exam.tryAgain}</button>
        )}
      </ActionBar>
    </>
  );
}

/**
 * A listening text: a button to hear it (in the mock exam only once, as in the exam), and after checking the script
 * with who says what.
 */
function Player({
  id, script, once, played, playing, checked, onPlay,
}: {
  id: string;
  script: string;
  once: boolean;
  played: boolean;
  playing: boolean;
  checked: boolean;
  onPlay: (id: string, script: string) => void;
}) {
  const { dict } = useI18n();
  const locked = once && played && !checked;
  return (
    <div className="card exam-text">
      <button className={playing ? "primary" : ""} disabled={locked || playing} onClick={() => onPlay(id, script)}>
        {playing ? `🔊 ${dict.exam.playing}` : `▶ ${dict.exam.play}`}
      </button>
      {locked && !playing && <p className="small muted">{dict.exam.playedOnce}</p>}
      {checked && (
        <details>
          <summary className="small">{dict.exam.transcript}</summary>
          <div dir="ltr">
            {scriptLines(script).map((l, i) => (
              <p key={i} className="story-text">
                {l.speaker && <strong>{l.speaker}: </strong>}
                {l.text}
              </p>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function Score({ right, total, guide }: { right: number; total: number; guide: Record<string, number> | null }) {
  const { dict, fill } = useI18n();
  return (
    <div className="card">
      <strong className="exam-score">{fill(dict.exam.score, { right, total })}</strong>
      {guide?.A2 !== undefined && guide?.B1 !== undefined && (
        <p className="small muted">{fill(dict.exam.scoreGuide, { a2: guide.A2, b1: guide.B1 })}</p>
      )}
    </div>
  );
}

/** One numbered item: its prompt, its choices as buttons, and after checking right or wrong with the reason. */
function Item({
  item, section, part, texts, value, checked, onChange,
}: {
  item: ReadingItem;
  section: ReadingSection;
  part: ReadingPart;
  texts: Record<string, string>;
  value: string | undefined;
  checked: boolean;
  onChange: (value: string) => void;
}) {
  const { dict, fill } = useI18n();
  const choices: { value: string; label: string }[] =
    item.type === "choice"
      ? item.options.map((o, i) => ({ value: letter(i), label: `${letter(i)}) ${o}` }))
      : item.type === "truefalse"
        ? [{ value: "richtig", label: part.labels.richtig }, { value: "falsch", label: part.labels.falsch }]
        : [...section.texts.map((t) => ({ value: t.key, label: t.key })), { value: "x", label: part.labels.none }];
  const labelOf = (v: string) => choices.find((c) => c.value === v)?.label ?? v;
  const good = value === item.answer;
  return (
    <div className={`exam-item ${checked ? (good ? "good" : "bad") : ""}`}>
      <p className="story-text" dir="ltr">
        <strong>{item.key}</strong> {item.prompt}
      </p>
      <span className={item.type === "choice" ? "exam-choices" : "topic-chips"} dir="ltr">
        {choices.map((c) => {
          const state = checked ? (c.value === item.answer ? "right" : c.value === value ? "wrong" : "") : "";
          return (
            <button
              key={c.value}
              type="button"
              disabled={checked}
              className={[value === c.value ? "chosen-level" : "", state].join(" ")}
              onClick={() => onChange(c.value)}
            >
              {c.label}
            </button>
          );
        })}
      </span>
      {checked && (
        <>
          {!good && <p className="small">{fill(dict.exam.rightAnswer, { answer: labelOf(item.answer) })}</p>}
          <p className="small muted">{texts[item.key]}</p>
        </>
      )}
    </div>
  );
}
