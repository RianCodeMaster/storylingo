"use client";

import { useState } from "react";
import { type Exam, type PlanPart, type PlanTask, type PlanTexts } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { speak } from "@/lib/speech";
import Fold from "./Fold";
import { DoneBar } from "./ItemBars";
import SpeechNote from "./SpeechNote";
import { Clock, Linkers, SelfCheck, Spoken, type Take, TakeBack, useTakes } from "./takes";
import ActionBar from "./ActionBar";

type Phase = "ready" | "partner" | "you" | "result";

/**
 * Exam mode for planning together (DTZ Sprechen Teil 3, docs/dtz.md): the sheet lies on the table, as in the exam;
 * the app is the partner and only speaks (its lines are written to fit whatever the learner proposes). After every
 * partner line the learner answers, recorded with a clock. Afterwards, turn by turn: what the partner said (now
 * with its text and meaning), the learner's recording, and the model answer; plus the B1 words heard and a
 * self-check per function (proposed, said yes, said no with a reason, asked, decided).
 */
export default function PlanExam({
  exam, part, texts, task, plain = false, onResult, onNext,
}: {
  /** A complete practice exam: the sheet in German only, as in the exam. */
  plain?: boolean;
  exam: Exam;
  part: PlanPart;
  texts: PlanTexts;
  task: PlanTask;
  /** The learner answered every turn. */
  onResult: () => void;
  onNext: () => void;
}) {
  const { dict, fill } = useI18n();
  const T = texts.tasks[task.key];
  const [phase, setPhase] = useState<Phase>("ready");
  const [index, setIndex] = useState(0);
  const [takes, setTakes] = useState<Take[]>([]);
  const [round, setRound] = useState(0);
  const { seconds, listening, noMic, take, say, finish } = useTakes(exam.target);

  async function start() {
    setTakes([]);
    setRound((r) => r + 1);
    const all: Take[] = [];
    for (const [i, turn] of task.turns.entries()) {
      setIndex(i);
      setPhase("partner");
      await say(turn.partner);
      setPhase("you");
      all.push(await take(part.timing.turn_max));
      setTakes([...all]);
    }
    setPhase("result");
    onResult();
  }

  if (phase === "result") {
    return (
      <>
        <div className="card">
          <strong>{dict.exam.result}</strong>
          <Linkers takes={takes} linkers={part.linkers} language={exam.target} />
        </div>
        <Fold title={dict.exam.listenBack}>
        {task.turns.map((turn, i) => (
          <div key={turn.key} className="exam-take">
            <p className="small">{texts.partner}</p>
            <Spoken text={turn.partner} language={exam.target} />
            <p className="small muted">{T?.turns[turn.key]?.partner}</p>
            {takes[i] && <TakeBack take={takes[i]} />}
            <div className="exam-line">
              <p className="small">{dict.exam.model}</p>
              <Spoken text={turn.answer} language={exam.target} />
              <p className="small muted">{T?.turns[turn.key]?.answer}</p>
            </div>
          </div>
        ))}
        <SpeechNote />
        </Fold>
        <SelfCheck
          key={round}
          items={[
            ...part.functions.map((f) => ({ key: f, label: texts.functions[f] })),
            { key: "linked", label: fill(dict.exam.checkLinked, { words: part.linkers.slice(0, 3).join(", ") }) },
          ]}
        />
        <DoneBar onAgain={() => void start()} onNext={onNext} />
      </>
    );
  }

  const turn = task.turns[index];
  return (
    <>
      <Sheet exam={exam} texts={texts} task={task} plain={plain} />
      {phase === "ready" && (
        <p className="muted">{dict.exam.planHint}</p>
      )}
      {(phase === "partner" || phase === "you") && (
        <div className="card">
          <p className="small">{fill(dict.exam.turnN, { n: index + 1, total: task.turns.length })}</p>
          {phase === "partner" ? (
            <p className="muted">🗣️ {dict.exam.partnerSpeaks}</p>
          ) : (
            <>
              <strong>{dict.exam.yourTurn}</strong>
              {listening && <Clock seconds={seconds} />}
              {noMic && <p className="small muted">{dict.exam.noMic}</p>}
            </>
          )}
        </div>
      )}
      {phase === "ready" && (
        <ActionBar>
          <span />
          <button type="button" className="primary action-main" onClick={() => void start()}>🎤 {dict.exam.start}</button>
        </ActionBar>
      )}
      {phase === "you" && listening && (
        <ActionBar>
          <span />
          <button type="button" className="primary action-main" onClick={finish}>✓ {dict.exam.finished}</button>
        </ActionBar>
      )}
      {phase === "you" && (
        <div className="card">
          <button onClick={() => speak(turn.partner, exam.target)}>🔊 {dict.exam.repeat}</button>
          <p className="small muted">{dict.exam.againHint}</p>
          <p className="story-text" dir="ltr">{part.again}</p>
        </div>
      )}
    </>
  );
}

/** The sheet on the table in the exam: the situation and the points to agree on, with their meaning. */
export function Sheet({ exam, texts, task, plain = false }: { exam: Exam; texts: PlanTexts; task: PlanTask; plain?: boolean }) {
  const T = texts.tasks[task.key];
  return (
    <div className="card exam-sheet">
      <p className="small muted">{texts.sheet}</p>
      <p className="story-text" dir="ltr">{task.situation}</p>
      {!plain && <p className="small muted">{T?.situation}</p>}
      <ul className="exam-points">
        {task.points.map((point, i) => (
          <li key={point}>
            <span dir="ltr">{point}</span> {!plain && <span className="small muted">{T?.points[i]}</span>}
          </li>
        ))}
      </ul>
      <button className="exam-speak" onClick={() => speak(task.situation, exam.target)} aria-label="🔊">
        🔊
      </button>
    </div>
  );
}
