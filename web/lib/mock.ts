import { type Exam, type Part, skillOf } from "./exam";

/**
 * Complete practice exams (docs/dtz.md, `mock` in content/exams/<target>/<exam>.yaml): every part of the exam once, in
 * the exam's order, made of the same items as the training. What a learner did is kept on this device, so an exam can
 * be taken in several sittings.
 *
 * The computer scores reading and listening. Writing and speaking are judged by people in the real exam, so here the
 * learner judges those against clear criteria; the result then follows the exam's own pass rule.
 */
export type Level = "below" | "A2" | "B1";
export const LEVELS: Level[] = ["below", "A2", "B1"];

export interface MockState {
  /** Per part that is finished: the right answers, or just done (writing, speaking). */
  parts: Record<string, { right: number; total: number } | true>;
  /** How the learner judges their own writing and speaking. */
  rated: { writing?: Level; speaking?: Level };
}

export const EMPTY: MockState = { parts: {}, rated: {} };

/** A practice exam's address: /<edition>/exam/<exam>/mock/<n>; without n the list of them. */
export const mockHref = (home: string, exam: string, n?: number) =>
  [`${home}/exam/${exam}/mock`, n].filter((x) => x !== undefined).join("/");

/** The parts of the n-th practice exam (from 1) with the items each one uses, in the exam's order. */
export function mockParts(exam: Exam, n: number): { part: Part; items: string[] }[] {
  const items = exam.mock?.exams[n - 1];
  if (!items) return [];
  return Object.entries(items).map(([key, list]) => ({ part: exam.parts.find((p) => p.key === key)!, items: list }));
}

/** Reading and listening together, when both are finished. */
export function writtenScore(state: MockState, exam: Exam, n: number): { right: number; total: number } | null {
  let right = 0;
  let total = 0;
  for (const { part } of mockParts(exam, n)) {
    if (skillOf(part) !== "reading" && skillOf(part) !== "listening") continue;
    const score = state.parts[part.key];
    if (!score || score === true) return null;
    right += score.right;
    total += score.total;
  }
  return total ? { right, total } : null;
}

export const levelOf = (right: number, score: { A2: number; B1: number }): Level =>
  right >= score.B1 ? "B1" : right >= score.A2 ? "A2" : "below";

export type Area = "speaking" | "answers" | "writing";
/**
 * The pass rule: B1 in speaking, B1 in at least one written area (reading with listening, or writing) and at least A2
 * in the other. Returns the areas that stand between the learner and B1; none: passed.
 */
export function missingForB1(levels: Record<Area, Level>): Area[] {
  const short: Area[] = levels.speaking === "B1" ? [] : ["speaking"];
  const { answers, writing } = levels;
  if (answers === "below") short.push("answers");
  if (writing === "below") short.push("writing");
  if (answers === "A2" && writing === "A2") short.push("answers", "writing");
  else if (answers !== "B1" && writing !== "B1" && (answers === "below") !== (writing === "below")) {
    // One area is too low and the other only A2: one of them still has to become B1.
    short.push(answers === "below" ? "writing" : "answers");
  }
  return short;
}

const storeKey = (exam: string, n: number) => `qissio.mock.${exam}.${n}`;

export function loadMock(exam: string, n: number): MockState {
  try {
    const raw = localStorage.getItem(storeKey(exam, n));
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as MockState) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function saveMock(exam: string, n: number, state: MockState) {
  try {
    localStorage.setItem(storeKey(exam, n), JSON.stringify(state));
  } catch {
    // Private windows can refuse storage: then the exam has to be done in one sitting.
  }
}
