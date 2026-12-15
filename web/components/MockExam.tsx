"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  type Answers, compose, composeFollowUps, type Exam, EXAMS, examHref, type LetterPart, type LetterTexts, loadAnswers,
  missing, type Part, partName, type PhotoTexts, type PlanTexts, type ReadingPart, type ReadingTexts, type SelfIntroPart,
  setsOf,
} from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import {
  type Area, EMPTY, type Level, levelOf, LEVELS, loadMock, missingForB1, mockHref, mockParts, type MockState, saveMock,
  writtenScore,
} from "@/lib/mock";
import { examProducts } from "@/lib/products";
import ActionBar from "./ActionBar";
import { ExamOffer, useExamAccess } from "./ExamAccess";
import ExamRow from "./ExamRow";
import LetterExam, { LetterSheet } from "./LetterExam";
import PhotoExam from "./PhotoExam";
import PlanExam from "./PlanExam";
import { ReadingSet } from "./ReadingTalk";
import { RecordExamStart } from "./RecordExamStart";
import SelfIntroExam from "./SelfIntroExam";
import TopBar from "./TopBar";
import { Waitlist } from "./Waitlist";

const ICON: Record<Part["kind"], string> = {
  "self-intro": "👋", photo: "🖼️", plan: "🗓️", letter: "✉️", reading: "📄", listening: "🎧",
};

/** The practice exams of an exam (/<edition>/exam/<exam>/mock): the first is free, the others are in the pack. */
export function MockList({ examId }: { examId: string }) {
  const { dict, edition, home, fill } = useI18n();
  const exam = EXAMS[examId];
  const access = useExamAccess(examId);
  const [done, setDone] = useState<Set<number>>(new Set());
  useEffect(() => {
    const all = EXAMS[examId]?.mock?.exams.map((_, i) => i + 1) ?? [];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only storage, unknown during server render
    setDone(new Set(all.filter((n) => mockParts(EXAMS[examId], n).every(({ part }) => loadMock(examId, n).parts[part.key]))));
  }, [examId]);
  if (!exam?.mock || !exam.texts[edition.base] || exam.target !== edition.target) return <main><TopBar title="404" /></main>;
  return (
    <main className="exam-list">
      <TopBar title={fill(dict.mock.title, { version: exam.mock.version })} back={examHref(home, exam.id)} exam={exam.id} />
      <nav className="exam-rows">
        {exam.mock.exams.map((_, i) => (
          <ExamRow
            key={i}
            href={mockHref(home, exam.id, i + 1)}
            icon="🎓"
            title={fill(dict.mock.examN, { n: i + 1 })}
            sub={access.offer && i < access.offer.free_items ? dict.mock.free : undefined}
            done={done.has(i + 1)}
            locked={access.locked(i)}
            main={i === 0 && !done.has(1)}
          />
        ))}
      </nav>
      <p className="small muted">{dict.mock.notOfficial}</p>
    </main>
  );
}

/**
 * One complete practice exam (/<edition>/exam/<exam>/mock/<n>): its parts in the order of the exam, each against the
 * clock with the same screens as the training's exam mode, and at the end the result under the exam's pass rule. The
 * learner can stop between two parts; what is finished stays on this device.
 */
export function MockExam({ examId, n }: { examId: string; n: number }) {
  const { dict, edition, home, fill } = useI18n();
  const exam = EXAMS[examId];
  const access = useExamAccess(examId);
  const [state, setState] = useState<MockState>(EMPTY);
  const [open, setOpen] = useState<string | null>(null); // the part being done, or "result"
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only storage, unknown during server render
    setState(loadMock(examId, n));
  }, [examId, n]);

  const texts = exam?.texts[edition.base];
  const stages = exam ? mockParts(exam, n) : [];
  if (!exam?.mock || !texts || exam.target !== edition.target || !stages.length) return <main><TopBar title="404" /></main>;

  const name = fill(dict.mock.examN, { n });
  const list = mockHref(home, exam.id);
  if (access.offer && n > access.offer.free_items) {
    const bar = <TopBar title={name} back={list} exam={exam.id} />;
    if (!access.ready) return <main>{bar}<p className="muted">{dict.common.loading}</p></main>;
    if (access.locked(n - 1)) return <main>{bar}<ExamOffer exam={exam.id} offer={access.offer} /></main>;
  }

  function change(next: MockState) {
    setState(next);
    saveMock(examId, n, next);
  }
  /** A finished part counts once: looking at the answers and trying again does not change the result. */
  function finish(key: string, score: { right: number; total: number } | true) {
    if (!state.parts[key]) change({ ...state, parts: { ...state.parts, [key]: score } });
  }
  function go(to: string | null) {
    setOpen(to);
    window.scrollTo(0, 0);
  }

  const waiting = stages.filter(({ part }) => !state.parts[part.key]);
  const stage = stages.find(({ part }) => part.key === open);
  if (stage) {
    const next = stages[stages.indexOf(stage) + 1];
    return (
      <main>
        <RecordExamStart exam={exam.id} part={`mock-${n}:${stage.part.key}`} />
        <TopBar title={partName(texts, stage.part.key)} back={list} exam={exam.id} />
        <Stage
          key={stage.part.key}
          exam={exam}
          part={stage.part}
          items={stage.items}
          onBack={() => go(null)}
          onResult={(score) => finish(stage.part.key, score)}
          onNext={() => go(next && !state.parts[next.part.key] ? next.part.key : null)}
        />
      </main>
    );
  }

  return (
    <main className="exam-list">
      <RecordExamStart exam={exam.id} part={`mock-${n}`} />
      <TopBar title={name} back={list} exam={exam.id} />
      {waiting.length === stages.length && <p>{fill(dict.mock.intro, { version: exam.mock.version })}</p>}
      {waiting.length === 0 && <Result exam={exam} n={n} state={state} onRate={(rated) => change({ ...state, rated })} />}
      <nav className="exam-rows">
        {stages.map(({ part }) => {
          const score = state.parts[part.key];
          const minutes = "timing" in part && part.timing && "minutes" in part.timing ? part.timing.minutes : null;
          return (
            <ExamRow
              key={part.key}
              onClick={() => go(part.key)}
              icon={ICON[part.kind]}
              title={partName(texts, part.key)}
              sub={score && score !== true ? fill(dict.exam.score, score) : minutes ? fill(dict.plan.minutes, { n: minutes }) : undefined}
              done={!!score}
            />
          );
        })}
      </nav>
      {waiting.length > 0 ? (
        <ActionBar>
          <span className="small muted">{dict.mock.pause}</span>
          <button type="button" className="primary action-main" onClick={() => go(waiting[0].part.key)}>
            {waiting.length === stages.length ? dict.exam.start : dict.exam.goOn}
          </button>
        </ActionBar>
      ) : (
        <>
          <button type="button" onClick={() => change(EMPTY)}>🔁 {dict.mock.restart}</button>
          {n < exam.mock.exams.length && (
            <ActionBar>
              <span />
              <Link className="cta action-main" href={mockHref(home, exam.id, n + 1)}>
                {fill(dict.mock.examN, { n: n + 1 })} <span className="arrow">→</span>
              </Link>
            </ActionBar>
          )}
        </>
      )}
    </main>
  );
}

/** One part of the practice exam, with the screens of the training's exam mode. */
function Stage({
  exam, part, items, onBack, onResult, onNext,
}: {
  exam: Exam;
  part: Part;
  items: string[];
  onBack: () => void;
  onResult: (score: { right: number; total: number } | true) => void;
  onNext: () => void;
}) {
  const { edition } = useI18n();
  const texts = exam.texts[edition.base].parts[part.key];
  const done = () => onResult(true);
  switch (part.kind) {
    case "reading":
    case "listening": {
      const group = setsOf(part as ReadingPart)[Number(items[0].replace("set-", "")) - 1];
      return (
        <ReadingSet
          exam={exam} part={part} texts={texts as ReadingTexts} sections={group} group={group}
          minutes={part.timing.minutes} onBack={onBack} onResult={(right, total) => onResult({ right, total })} onNext={onNext}
        />
      );
    }
    case "letter":
      return <Letter exam={exam} part={part} texts={texts as LetterTexts} items={items} onResult={done} onNext={onNext} />;
    case "photo":
      return (
        <PhotoExam
          exam={exam} part={part} texts={texts as PhotoTexts} topic={part.topics.find((t) => t.key === items[0])!}
          onResult={done} onNext={onNext}
        />
      );
    case "plan":
      return (
        <PlanExam
          exam={exam} part={part} texts={texts as PlanTexts} task={part.tasks.find((t) => t.key === items[0])!} plain
          onResult={done} onNext={onNext}
        />
      );
    case "self-intro":
      return <Intro exam={exam} part={part} onResult={done} onNext={onNext} />;
  }
}

/** Writing: as in the exam, the learner reads both sheets and chooses one. */
function Letter({
  exam, part, texts, items, onResult, onNext,
}: {
  exam: Exam; part: LetterPart; texts: LetterTexts; items: string[]; onResult: () => void; onNext: () => void;
}) {
  const { dict } = useI18n();
  const [chosen, setChosen] = useState<string | null>(items.length === 1 ? items[0] : null);
  const tasks = items.map((key) => part.tasks.find((t) => t.key === key)!);
  const task = tasks.find((t) => t.key === chosen);
  if (task) return <LetterExam exam={exam} part={part} texts={texts} task={task} plain onResult={onResult} onNext={onNext} />;
  return (
    <>
      <p>{dict.mock.chooseLetter}</p>
      {tasks.map((t, i) => (
        <section key={t.key}>
          <LetterSheet texts={texts} task={t} plain />
          <button type="button" className="primary" onClick={() => { setChosen(t.key); window.scrollTo(0, 0); }}>
            {dict.mock.writeThis} {"AB"[i]}
          </button>
        </section>
      ))}
    </>
  );
}

/** Introducing yourself needs the learner's own facts; without them this part is made ready first, or skipped. */
function Intro({ exam, part, onResult, onNext }: { exam: Exam; part: SelfIntroPart; onResult: () => void; onNext: () => void }) {
  const { dict, edition, home } = useI18n();
  const [answers, setAnswers] = useState<Answers | null | undefined>(undefined);
  useEffect(() => {
    const saved = loadAnswers(exam.id, part.key);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only storage, unknown during server render
    setAnswers(saved && !missing(part, saved).length ? saved : null);
  }, [exam.id, part]);
  if (answers === undefined) return null;
  if (answers) {
    return (
      <SelfIntroExam
        exam={exam} part={part} lines={compose(exam, part, edition.base, answers)}
        followups={composeFollowUps(exam, part, edition.base, answers)} onResult={onResult} onNext={onNext}
      />
    );
  }
  return (
    <>
      <div className="card">
        <p>{dict.mock.introFirst}</p>
        <Link className="cta" href={examHref(home, exam.id, part.key)}>{dict.mock.introMake} <span className="arrow">→</span></Link>
      </div>
      <ActionBar>
        <span />
        <button type="button" className="action-main" onClick={() => { onResult(); onNext(); }}>{dict.exam.skip}</button>
      </ActionBar>
    </>
  );
}

/** The result: reading and listening scored, writing and speaking judged by the learner, then the exam's pass rule. */
function Result({ exam, n, state, onRate }: {
  exam: Exam; n: number; state: MockState; onRate: (rated: MockState["rated"]) => void;
}) {
  const { dict, edition, fill } = useI18n();
  const written = writtenScore(state, exam, n);
  const { writing, speaking } = state.rated;
  const answers = written && levelOf(written.right, exam.mock!.score);
  const short = answers && writing && speaking ? missingForB1({ answers, writing, speaking }) : null;
  const pack = examProducts(edition, exam.id, new Set())[0];
  const AREA: Record<Area, string> = { answers: dict.mock.areaAnswers, writing: dict.mock.areaWriting, speaking: dict.mock.areaSpeaking };
  const LEVEL: Record<Level, string> = { below: dict.mock.below, A2: "A2", B1: "B1" };
  const rate = (area: "writing" | "speaking", hint: string) => (
    <div className="mock-rate">
      <strong>{AREA[area]}</strong>
      <p className="small muted">{hint}</p>
      <span className="topic-chips">
        {LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            className={state.rated[area] === level ? "chosen-level" : ""}
            aria-pressed={state.rated[area] === level}
            onClick={() => onRate({ ...state.rated, [area]: level })}
          >
            {LEVEL[level]}
          </button>
        ))}
      </span>
    </div>
  );
  return (
    <>
      <section className="card">
        <h2>{dict.mock.result}</h2>
        {written && answers && (
          <div className="mock-rate">
            <strong>{AREA.answers}: {LEVEL[answers]}</strong>
            <p className="small muted">
              {fill(dict.exam.score, written)} · {fill(dict.mock.scale, { a2: exam.mock!.score.A2, b1: exam.mock!.score.B1 })}
            </p>
          </div>
        )}
        {rate("writing", dict.mock.rateWriting)}
        {rate("speaking", dict.mock.rateSpeaking)}
        {short ? (
          <p className={short.length ? "exam-verdict short" : "exam-verdict good"}>
            {short.length
              ? `💪 ${fill(dict.mock.notYet, { areas: short.map((a) => AREA[a]).join(", ") })}`
              : `🎉 ${dict.mock.passed}`}
          </p>
        ) : (
          <p className="small muted">{dict.mock.rateFirst}</p>
        )}
        <details>
          <summary className="small">{dict.mock.ruleTitle}</summary>
          <p className="small muted">{dict.mock.rule}</p>
        </details>
      </section>
      {pack && <Waitlist product={pack} track="mock" title={dict.mock.mailTitle} line={dict.mock.mailLine} button={dict.mock.mailButton} />}
    </>
  );
}
