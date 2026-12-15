"use client";

import { useEffect, useState } from "react";
import {
  type Exam, examHref, letter, type ReadingItem, type ReadingPart, type ReadingSection, type ReadingTexts, setsOf,
} from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { doneId, useDone } from "@/lib/progress";
import { scriptLines, speakScript, stopSpeaking } from "@/lib/speech";
import HowItWorks from "./HowItWorks";
import { clock } from "./takes";
import ActionBar from "./ActionBar";
import { useExamAccess } from "./ExamAccess";
import ExamRow from "./ExamRow";
import Fold from "./Fold";
import { DoneBar, useNext } from "./ItemBars";
import Steps from "./Steps";

type Mode = { kind: "list" } | { kind: "section"; section: ReadingSection } | { kind: "mock" };

/**
 * Exam part "reading" (DTZ Lesen) or "listening" (DTZ Hören), docs/dtz.md, in two pages. The part's page
 * (ReadingList): its sets, each a full exam. A set's page (ReadingSetView): its sections, one after the other, or
 * the mock exam against the clock. One text with its questions per screen; the learner answers first and checks at
 * the end; then the score, and behind one line every item with the right answer and why, in their own language. In listening the texts are spoken by the browser voice (each
 * speaker their own voice) and shown only after checking; in the mock exam each plays once, as in the exam.
 */
export function ReadingList({ exam, part }: { exam: Exam; part: ReadingPart }) {
  const { dict, edition, home, fill } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as ReadingTexts;
  const sets = setsOf(part);
  const { done } = useDone(exam.id);
  const access = useExamAccess(exam.id);
  return (
    <>
      <nav className="exam-rows">
        {sets.map((group, i) => (
          <ExamRow
            key={i}
            href={examHref(home, exam.id, part.key, `set-${i + 1}`)}
            icon={part.kind === "listening" ? "🎧" : "📄"}
            title={fill(dict.exam.setTitle, { n: i + 1 })}
            sub={fill(dict.exam.itemCount, { n: group.reduce((n, s) => n + s.items.length, 0) })}
            done={done.has(doneId(part.key, `set-${i + 1}`))}
            locked={access.locked(i)}
          />
        ))}
      </nav>
      <HowItWorks intro={T.intro} />
    </>
  );
}

/** One set: its mock exam, or one of its sections to practise (on this page, one at a time). */
export function ReadingSetView({ exam, part, index }: { exam: Exam; part: ReadingPart; index: number }) {
  const { dict, edition, fill } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as ReadingTexts;
  const [mode, setMode] = useState<Mode>({ kind: "list" });
  const group = setsOf(part)[index];
  const item = `set-${index + 1}`;
  const { done, mark } = useDone(exam.id);
  const next = useNext(exam, part, item);
  const sectionId = (s: ReadingSection) => `${item}:${s.key}`;
  const open = group.filter((s) => !done.has(doneId(part.key, sectionId(s))));

  /** Sections answered and checked; with all of them the whole set is done. */
  function finished(sections: ReadingSection[]) {
    for (const s of sections) mark(part.key, sectionId(s));
    if (open.every((s) => sections.includes(s))) mark(part.key, item);
  }

  if (mode.kind !== "list") {
    const sections = mode.kind === "mock" ? group : [mode.section];
    const following = mode.kind === "mock" ? null : group[group.indexOf(mode.section) + 1];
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
        onResult={() => finished(sections)}
        onNext={() => (following ? setMode({ kind: "section", section: following }) : next())}
      />
    );
  }

  return (
    <>
      <nav className="exam-rows">
        {group.map((s) => (
          <ExamRow
            key={s.key}
            onClick={() => setMode({ kind: "section", section: s })}
            icon={part.kind === "listening" ? "🎧" : "📄"}
            title={T.sections[s.key]?.title ?? s.key}
            sub={fill(dict.exam.itemCount, { n: s.items.length })}
            done={!open.includes(s)}
          />
        ))}
      </nav>
      <ActionBar>
        {/* First the sections, without a clock; with all of them done, the mock exam is the next thing. */}
        {open.length > 0 ? (
          <button type="button" className="wizard-back" onClick={() => setMode({ kind: "mock" })}>🎓 {dict.exam.examMode}</button>
        ) : (
          <button type="button" className="wizard-back" onClick={next}>{dict.wizard.next}</button>
        )}
        <button
          type="button"
          className="primary action-main"
          onClick={() => setMode(open.length ? { kind: "section", section: open[0] } : { kind: "mock" })}
        >
          {open.length ? dict.wizard.begin : `🎓 ${dict.exam.examMode} (${part.timing.minutes} min)`}
        </button>
      </ActionBar>
    </>
  );
}

/** Some sections answered and checked together: one section to practise, or all of them as a mock exam. */
export function ReadingSet({
  exam, part, texts, sections, group, minutes, onBack, onResult, onNext,
}: {
  exam: Exam;
  part: ReadingPart;
  texts: ReadingTexts;
  sections: ReadingSection[];
  group: ReadingSection[]; // the whole set these sections belong to (for numbering and the score guide)
  minutes: number | null; // a mock exam's time; null: no clock
  onBack: () => void;
  onResult: (right: number, total: number) => void; // the answers were checked
  onNext: () => void;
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

  const itemView = (section: ReadingSection, item: ReadingItem) => (
    <Item key={item.key} item={item} section={section} part={part} texts={texts.sections[section.key]?.items ?? {}}
      value={answers[item.key]} checked={checked}
      onChange={(v) => setAnswers((a) => ({ ...a, [item.key]: v }))} />
  );
  // One question per screen, under its text. A long text keeps its questions together (nobody wants to scroll past it
  // every time), and questions that choose between the texts need all of them in sight.
  const LONG = 450;
  const screens = sections.flatMap((section) => {
    const S = texts.sections[section.key];
    // With one text every question is about it, also when the exam file does not say so.
    const only = section.texts.length === 1 ? section.texts[0].key : null;
    const about = (i: ReadingItem) => i.text ?? only;
    const loose = section.items.filter((i) => !about(i));
    const groups = loose.length
      ? [{ shown: section.texts, asked: section.items }]
      : section.texts.flatMap((t) => {
          const own = section.items.filter((i) => about(i) === t.key);
          // Heard only once in the mock exam: then its questions have to be in sight before it is played.
          const together = checked || (listening && minutes !== null) || t.body.length > LONG;
          return together ? [{ shown: [t], asked: own }] : own.map((i) => ({ shown: [t], asked: [i] }));
        });
    return groups.map(({ shown, asked }, g) => (
      <section key={`${section.key}/${g}`} className="exam-reading">
        {sections.length > 1 && <h3>{S?.title}</h3>}
        {g === 0 && (
          <details className="exam-instruction">
            <summary className="muted" dir="ltr">{section.instruction}</summary>
            <p className="small muted">{S?.instruction}</p>
          </details>
        )}
        {shown.map((t) => (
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
            {asked.filter((i) => about(i) === t.key).map((i) => itemView(section, i))}
          </div>
        ))}
        {loose.map((i) => itemView(section, i))}
      </section>
    ));
  });

  function stopAll() {
    stopSpeaking();
    setPlaying(null);
  }

  if (checked) {
    return (
      <>
        <Score right={right} total={items.length} guide={full ? part.score : null} />
        <Fold title={dict.exam.seeAnswers}>{screens}</Fold>
        <DoneBar onAgain={again} onNext={onNext} />
      </>
    );
  }
  return (
    <>
      {left !== null && (
        <p className={left < 0 ? "exam-timer error" : "exam-timer"}>⏱ {fill(dict.exam.timeLeft, { time: clock(Math.abs(left)) })}</p>
      )}
      <Steps
        steps={screens}
        doneLabel={dict.exam.checkAnswers}
        onStep={stopAll}
        onBack={onBack}
        onDone={() => {
          stopAll();
          setChecked(true);
          onResult(right, items.length);
          window.scrollTo(0, 0);
        }}
      />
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
    <div className="card exam-end">
      <span aria-hidden>{right * 2 >= total ? "🎉" : "💪"}</span>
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
