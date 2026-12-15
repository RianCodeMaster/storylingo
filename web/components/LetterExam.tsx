"use client";

import { useEffect, useRef, useState } from "react";
import {
  checkLetter, type Exam, type LetterPart, type LetterTask, type LetterTexts, loadDraft, saveDraft,
} from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import Fold from "./Fold";
import { DoneBar } from "./ItemBars";
import { clock, SelfCheck } from "./takes";
import ActionBar from "./ActionBar";

/**
 * Writing in exam mode (DTZ Schreiben, docs/dtz.md): the sheet, a text field with buttons for ä, ö, ü, ß (not on
 * every keyboard), a clock against the exam's minutes and a word count against the guideline. The text is kept on
 * the device while writing. "Check" shows what a computer can check (greeting, ending, length, no du in a formal
 * letter, linkers), a self-check per point of the sheet, and the model letter next to the learner's own.
 */
export default function LetterExam({
  exam, part, texts, task, plain = false, onResult, onNext,
}: {
  exam: Exam;
  part: LetterPart;
  texts: LetterTexts;
  task: LetterTask;
  /** A complete practice exam: the sheet in German only, as in the exam. */
  plain?: boolean;
  /** The learner had the letter checked. */
  onResult: () => void;
  onNext: () => void;
}) {
  const { dict, fill } = useI18n();
  const T = texts.tasks[task.key];
  const [text, setText] = useState("");
  const [checked, setChecked] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const field = useRef<HTMLTextAreaElement>(null);

  // The draft comes from this device only, so it is read after the first render.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only storage, unknown during server render
    setText(loadDraft(exam.id, part.key, task.key));
  }, [exam.id, part.key, task.key]);

  // The clock runs while writing (not while reading the result).
  useEffect(() => {
    if (checked) return;
    const began = Date.now() - seconds * 1000;
    const tick = setInterval(() => setSeconds((Date.now() - began) / 1000), 1000);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restarts only when writing resumes
  }, [checked]);

  function change(value: string) {
    setText(value);
    saveDraft(exam.id, part.key, task.key, value);
  }

  /** A letter from the buttons, typed where the cursor is. */
  function type(letter: string) {
    const el = field.current;
    if (!el) return change(text + letter);
    const at = el.selectionStart ?? text.length;
    const to = el.selectionEnd ?? at;
    change(text.slice(0, at) + letter + text.slice(to));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(at + letter.length, at + letter.length);
    });
  }

  const result = checkLetter(part, task, text);

  if (checked) {
    const example = (list: string[]) => (task.register === "formal" ? list[0] : list[list.length - 1]);
    return (
      <>
        <div className="card">
          <strong>{dict.exam.autoChecks}</strong>
          <Check ok={result.opening} good={dict.exam.hasOpening} bad={fill(dict.exam.noOpening, { example: example(part.openings) })} />
          <Check ok={result.closing} good={dict.exam.hasClosing} bad={fill(dict.exam.noClosing, { example: example(part.closings) })} />
          <Check
            ok={result.words >= part.words}
            good={fill(dict.exam.lengthOk, { n: result.words })}
            bad={fill(dict.exam.lengthShort, { n: result.words, guide: part.words })}
          />
          {task.register === "formal" && (
            <Check
              ok={result.informal.length === 0}
              good={dict.exam.registerOk}
              bad={fill(dict.exam.registerBad, { words: result.informal.join(", ") })}
            />
          )}
          {result.linkers.length > 0 ? (
            <>
              <p className="small">{dict.exam.linkersUsed}</p>
              <p className="topic-chips">
                {result.linkers.map((w) => <span key={w} className="exam-word used" dir="ltr">✓ {w}</span>)}
              </p>
            </>
          ) : (
            <p className="small muted">{dict.exam.linkersTry} <bdi dir="ltr">{part.linkers.slice(0, 3).join(", ")}</bdi></p>
          )}
        </div>
        <SelfCheck items={task.points.map((p, i) => ({ key: String(i), label: `${i + 1}. ${T?.points[i] ?? p}` }))} />
        <Fold title={dict.exam.compareLetter}>
          <strong>{dict.exam.yourLetter}</strong>
          <p className="exam-letter" dir="ltr">{text}</p>
          <ModelLetter exam={exam} texts={texts} task={task} />
        </Fold>
        <DoneBar onAgain={() => setChecked(false)} onNext={onNext} />
      </>
    );
  }

  const total = part.timing.minutes;
  return (
    <>
      {/* The points stay in sight while writing; what they mean is on the sheet, one tap away. */}
      <details className="card fold">
        <summary>
          <ol className="exam-points" dir="ltr">{task.points.map((p) => <li key={p}>{p}</li>)}</ol>
          <span className="small muted">{dict.exam.wholeTask}</span>
        </summary>
        <LetterSheet texts={texts} task={task} plain={plain} />
      </details>
      <div className="exam-keys" dir="ltr">
        {part.keys.map((k) => (
          <button key={k} type="button" onClick={() => type(k)}>
            {k}
          </button>
        ))}
      </div>
      <textarea
        ref={field}
        className="exam-write"
        dir="ltr"
        lang={exam.target}
        rows={12}
        value={text}
        placeholder={dict.exam.writeHere}
        onChange={(e) => change(e.target.value)}
      />
      <p className="small muted">
        {fill(dict.exam.wordCount, { n: result.words, guide: part.words })} ·{" "}
        <span className={seconds > total * 60 ? "error" : ""}>
          {fill(dict.exam.timeUsed, { time: clock(seconds), total })}
        </span>
      </p>
      <ActionBar>
        <span />
        <button type="button" className="primary action-main" disabled={!text.trim()} onClick={() => { setChecked(true); onResult(); window.scrollTo(0, 0); }}>
          {dict.exam.checkLetter} →
        </button>
      </ActionBar>
    </>
  );
}

function Check({ ok, good, bad }: { ok: boolean; good: string; bad: string }) {
  return <p className={ok ? "exam-verdict good" : "exam-verdict short"}>{ok ? `✓ ${good}` : `✗ ${bad}`}</p>;
}

/** The task sheet: the situation and the four points, each with its meaning, and whether it is formal or personal. */
export function LetterSheet({ texts, task, plain = false }: { texts: LetterTexts; task: LetterTask; plain?: boolean }) {
  const T = texts.tasks[task.key];
  return (
    <div className="card exam-sheet">
      <p className="small muted">
        {texts.sheet} · {texts.register[task.register]}
      </p>
      <p className="story-text" dir="ltr">{task.situation}</p>
      {!plain && <p className="small muted">{T?.situation}</p>}
      <ol className="exam-points">
        {task.points.map((point, i) => (
          <li key={point}>
            <span dir="ltr">{point}</span> {!plain && <span className="small muted">{T?.points[i]}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The model letter, line by line with its meaning, each answering line marked with the point it answers. */
export function ModelLetter({ exam, texts, task }: { exam: Exam; texts: LetterTexts; task: LetterTask }) {
  const { dict, fill } = useI18n();
  const T = texts.tasks[task.key];
  return (
    <div className="exam-take">
      <strong>{dict.exam.modelLetter}</strong>
      {task.letter.map((line) => (
        <div key={line.key} className="exam-line">
          {line.point > 0 && <span className="exam-point">{fill(dict.exam.pointN, { n: line.point })}</span>}
          <p className="story-text" dir="ltr" lang={exam.target}>{line.text}</p>
          <p className="small muted">{T?.letter[line.key]}</p>
        </div>
      ))}
    </div>
  );
}
