import exams from "./exams.json";
import type { Edition } from "./editions";

/**
 * Exams you can train for, generated from content/exams/<target>/<exam>.yaml by `storylingo.py sync` (never edit
 * exams.json by hand; docs/dtz.md). An exam belongs to a target language, so every edition with that target offers
 * it; its texts around the German come from the edition's base language.
 */
export interface Option {
  key: string;
  say: string;
}
export interface Field {
  key: string;
  kind: "text" | "year" | "choice" | "multi";
  options: Option[];
  optional: boolean;
  when: Record<string, string>;
}
export interface Line {
  key: string;
  text: string;
  when: Record<string, string>;
}
/** A question the examiner asks after the introduction (Teil 1b); question and answer may use the learner's facts. */
export interface FollowUp {
  key: string;
  level: "A2" | "B1";
  question: string;
  answer: string;
  when: Record<string, string>;
}
export interface SelfIntroPart {
  key: string;
  kind: "self-intro";
  keywords: string[];
  fields: Field[];
  lines: Line[];
  // Exam mode (when there are follow-ups).
  task: string | null;
  again: string | null;
  timing: { talk_min: number; talk_max: number; answer_max: number } | null;
  linkers: string[];
  followups: FollowUp[];
}
/** A sentence of a photo's model answer, in one step of the frame (describe, experience, home). */
export interface TopicLine {
  key: string;
  step: string;
  text: string;
}
export interface Topic {
  key: string;
  picture: string;
  lines: TopicLine[];
  questions: { key: string; level: "A2" | "B1"; text: string; answer: string }[];
}
export interface PhotoPart {
  key: string;
  kind: "photo";
  task: string;
  again: string; // how to ask the examiner to repeat a question
  timing: { talk_min: number; talk_max: number; answer_max: number }; // seconds, for exam mode
  linkers: string[]; // words that make it sound B1 (weil, denn …)
  steps: string[];
  phrases: { key: string; step: string; text: string }[];
  topics: Topic[];
}
/** A planning task (DTZ Sprechen Teil 3): the sheet, and per turn what the partner (the app) says and a model answer. */
export interface PlanTask {
  key: string;
  situation: string;
  points: string[];
  turns: { key: string; partner: string; answer: string }[];
}
export interface PlanPart {
  key: string;
  kind: "plan";
  timing: { turn_max: number }; // seconds per answer in exam mode
  linkers: string[];
  again: string; // how to ask the partner to say it again
  functions: string[]; // propose, agree, disagree …
  phrases: { key: string; step: string; text: string }[]; // step: the function the phrase belongs to
  tasks: PlanTask[];
}
/** A writing task (DTZ Schreiben): the sheet, and a model letter whose lines say which point (1–4; 0: frame) they answer. */
export interface LetterTask {
  key: string;
  register: "formal" | "informal";
  situation: string;
  points: string[];
  letter: { key: string; point: number; text: string }[];
}
export interface LetterPart {
  key: string;
  kind: "letter";
  timing: { minutes: number };
  words: number; // a guideline for the length
  linkers: string[];
  keys: string[]; // letters to type with buttons (ä, ö …)
  openings: string[];
  closings: string[];
  informal: string[]; // words a formal letter must not use
  functions: string[];
  phrases: { key: string; step: string; text: string }[];
  tasks: LetterTask[];
}
/** Reading in the exam's format (DTZ Lesen): sections of texts and numbered items. */
export interface ReadingItem {
  key: string; // its number on the answer sheet
  type: "choice" | "truefalse" | "match";
  prompt: string;
  options: string[]; // choice: a, b, c …
  text: string | null; // shown right after this text
  answer: string; // choice: a letter; truefalse: richtig / falsch; match: a text key or x
}
export interface ReadingSection {
  key: string;
  instruction: string;
  texts: { key: string; title: string | null; body: string }[];
  items: ReadingItem[];
}
export interface ReadingPart {
  key: string;
  kind: "reading" | "listening"; // listening: the texts are scripts, spoken and shown only after checking
  timing: { minutes: number };
  score: Record<string, number>; // level -> correct items needed (a guideline)
  labels: { richtig: string; falsch: string; none: string };
  sections: ReadingSection[];
  sets: string[][]; // several full exams: the section keys of each (empty: all sections are one set)
}

/** The sets of a reading or listening part: each a full exam's sections, in order. */
export const setsOf = (part: ReadingPart): ReadingSection[][] =>
  part.sets.length
    ? part.sets.map((keys) => keys.map((k) => part.sections.find((s) => s.key === k)!))
    : [part.sections];
export type Part = SelfIntroPart | PhotoPart | PlanPart | LetterPart | ReadingPart;

export interface SelfIntroTexts {
  title: string;
  intro: string;
  keywords: string;
  fields: Record<string, { label: string; help?: string }>;
  options: Record<string, Record<string, string>>;
  lines: Record<string, string>;
  followups?: Record<string, { question: string; answer: string }>;
}
export interface PhotoTexts {
  title: string;
  intro: string;
  task: string;
  frame: string;
  try: string;
  steps: Record<string, string>;
  phrases: Record<string, string>;
  topics: Record<
    string,
    { title: string; lines: Record<string, string>; questions: Record<string, { question: string; answer: string }> }
  >;
}
export interface PlanTexts {
  title: string;
  intro: string;
  toolbox: string;
  sheet: string;
  partner: string;
  you: string;
  functions: Record<string, string>;
  phrases: Record<string, string>;
  tasks: Record<
    string,
    { title: string; situation: string; points: string[]; turns: Record<string, { partner: string; answer: string }> }
  >;
}
export interface LetterTexts {
  title: string;
  intro: string;
  toolbox: string;
  sheet: string;
  tips: string[];
  register: Record<string, string>;
  functions: Record<string, string>;
  phrases: Record<string, string>;
  tasks: Record<string, { title: string; situation: string; points: string[]; letter: Record<string, string> }>;
}
export interface ReadingTexts {
  title: string;
  intro: string;
  sections: Record<string, { title: string; instruction: string; items: Record<string, string> }>;
}
export type PartTexts = SelfIntroTexts | PhotoTexts | PlanTexts | LetterTexts | ReadingTexts;

/** The letter of the n-th option: a, b, c … */
export const letter = (i: number) => String.fromCharCode(97 + i);

/** The words of a text, lower case, for the letter checks. */
const tokens = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/**
 * What a computer can check in a learner's letter: a greeting at the start, an ending, the length, no du in a formal
 * letter, and which linkers (weil, denn …) it uses. Whether the four points are answered the learner checks.
 */
export function checkLetter(part: LetterPart, task: LetterTask, text: string) {
  const first = text.trim().split(/\r?\n/)[0]?.trim().toLowerCase() ?? "";
  const lower = text.toLowerCase();
  const words = tokens(text);
  return {
    opening: part.openings.some((o) => first.startsWith(o.toLowerCase())),
    closing: part.closings.some((c) => lower.includes(c.toLowerCase())),
    words: words.length,
    informal: task.register === "formal" ? part.informal.filter((w) => words.includes(w.toLowerCase())) : [],
    linkers: part.linkers.filter((l) => ` ${words.join(" ")} `.includes(` ${l.toLowerCase()} `)), // "por eso" is two words
  };
}
export interface ExamTexts {
  name: string;
  tagline?: string; // one short line for the exam's home (docs/ux.md); intro is the longer explanation
  intro: string;
  and: string;
  parts: Record<string, PartTexts>;
}
export interface Exam {
  id: string;
  target: string;
  level: string;
  and: string;
  /** The study plan's rules (lib/plan.ts): the basics' split and the phases by weeks left. */
  plan: {
    basics: Record<"words" | "phrases" | "stories", number>;
    phases: { key: string; weeks: number; basics: number; parts: number }[];
  } | null;
  /** Complete practice exams (lib/mock.ts): per exam, part key -> its items, in the exam's order. */
  mock: { version: string; since: string; score: { A2: number; B1: number }; exams: Record<string, string[]>[] } | null;
  parts: Part[];
  texts: Record<string, ExamTexts>;
}

export const EXAMS = exams as unknown as Record<string, Exam>;

/** The exams an edition offers: those of its target language that have texts in its base language. */
export const examsOf = (edition: Edition) =>
  Object.values(EXAMS).filter((e) => e.target === edition.target && e.texts[edition.base]);

/** The learner's answers to a part's fields: text, a year, an option key, or option keys (multi). */
export type Answers = Record<string, string | string[]>;

const filled = (v: string | string[] | undefined) => (Array.isArray(v) ? v.length > 0 : !!v?.trim());

/** A field is asked when its `when` holds (e.g. the job only for someone who works). */
export const asked = (field: Field, answers: Answers) =>
  Object.entries(field.when).every(([name, value]) => answers[name] === value);

/** Missing answers that the text needs (the optional fields may stay empty). */
export const missing = (part: SelfIntroPart, answers: Answers) =>
  part.fields.filter((f) => !f.optional && asked(f, answers) && !filled(answers[f.key])).map((f) => f.key);

/** "A", "A und B", "A, B und C": a list as one says it in that language. */
function list(items: string[], and: string): string {
  if (items.length < 2) return items[0] ?? "";
  // Spanish "y" becomes "e" before an i sound: "árabe e inglés" (but "y hielo").
  if (and === " y " && /^h?[ií](?!e)/i.test(items.at(-1)!)) and = " e ";
  return `${items.slice(0, -1).join(", ")}${and}${items.at(-1)}`;
}

export interface PersonalLine {
  key: string;
  text: string; // in the target language, to practise
  meaning: string; // in the base language, to understand
}

/**
 * Filling the learner's facts into a template: in the target language the options sound as their `say` ("aus dem
 * Irak"), in the meaning as the base language's name for them ("العراق"); typed answers stay as typed in both. And
 * whether a `when` holds for these answers.
 */
function filler(exam: Exam, part: SelfIntroPart, base: string, answers: Answers) {
  const texts = exam.texts[base].parts[part.key] as SelfIntroTexts;
  const fields = Object.fromEntries(part.fields.map((f) => [f.key, f]));
  const value = (key: string, inTarget: boolean) => {
    const field = fields[key];
    const answer = answers[key];
    if (!field || answer === undefined) return "";
    if (field.kind === "text" || field.kind === "year") return String(answer).trim();
    const keys = Array.isArray(answer) ? answer : [answer];
    const names = keys.map((k) =>
      inTarget ? (field.options.find((o) => o.key === k)?.say ?? "") : (texts.options[key]?.[k] ?? ""),
    );
    return list(names.filter(Boolean), inTarget ? exam.and : exam.texts[base].and);
  };
  return {
    texts,
    holds: (when: Record<string, string>) =>
      Object.entries(when).every(([name, want]) => (want === "filled" ? filled(answers[name]) : answers[name] === want)),
    fill: (template: string, inTarget: boolean) => template.replace(/\{(\w+)\}/g, (_, key: string) => value(key, inTarget)),
  };
}

/** The learner's own text: every line whose `when` holds, with their answers filled in. */
export function compose(exam: Exam, part: SelfIntroPart, base: string, answers: Answers): PersonalLine[] {
  const { texts, holds, fill } = filler(exam, part, base, answers);
  return part.lines.filter((line) => holds(line.when)).map((line) => ({
    key: line.key,
    text: fill(line.text, true),
    meaning: fill(texts.lines[line.key] ?? "", false),
  }));
}

export interface PersonalFollowUp {
  key: string;
  level: "A2" | "B1";
  question: string;
  questionMeaning: string;
  answer: string;
  answerMeaning: string;
}

/** The examiner's follow-up questions that fit these answers, filled in with them (model answers included). */
export function composeFollowUps(exam: Exam, part: SelfIntroPart, base: string, answers: Answers): PersonalFollowUp[] {
  const { texts, holds, fill } = filler(exam, part, base, answers);
  return part.followups.filter((q) => holds(q.when)).map((q) => ({
    key: q.key,
    level: q.level,
    question: fill(q.question, true),
    questionMeaning: fill(texts.followups?.[q.key]?.question ?? "", false),
    answer: fill(q.answer, true),
    answerMeaning: fill(texts.followups?.[q.key]?.answer ?? "", false),
  }));
}

/** Where a photo part's picture is served (made by `py exams.py pictures` into web/public/exams/). */
export const photoUrl = (exam: Exam, topic: Topic) => `/exams/${exam.id}/${topic.key}.webp`;

// A letter being written stays on this device too (per exam, part and task), so leaving the page loses nothing.
const draftKey = (exam: string, part: string, task: string) => `qissio.exam.${exam}.${part}.${task}`;

export function loadDraft(exam: string, part: string, task: string): string {
  try {
    return localStorage.getItem(draftKey(exam, part, task)) ?? "";
  } catch {
    return "";
  }
}

export function saveDraft(exam: string, part: string, task: string, text: string) {
  try {
    localStorage.setItem(draftKey(exam, part, task), text);
  } catch {}
}

// The answers stay on this device only (they are personal: name, family, birthplace), per exam and part.
const storeKey = (exam: string, part: string) => `qissio.exam.${exam}.${part}`;

export function loadAnswers(exam: string, part: string): Answers | null {
  try {
    const raw = localStorage.getItem(storeKey(exam, part));
    return raw ? (JSON.parse(raw) as Answers) : null;
  } catch {
    return null;
  }
}

export function saveAnswers(exam: string, part: string, answers: Answers) {
  try {
    localStorage.setItem(storeKey(exam, part), JSON.stringify(answers));
  } catch {}
}

// ---------------------------------------------------------------- navigation (docs/dtz.md, "one thing per page")
// /<edition>/exam/<exam>                  the exam's home: plan summary, a tile per part, grouped by skill
// /<edition>/exam/<exam>/plan             the study plan
// /<edition>/exam/<exam>/<part>           a part: its short intro, its tools, its items to choose from
// /<edition>/exam/<exam>/<part>/<item>    one item: a photo, a task, a letter, a reading or listening set

export type Skill = "speaking" | "writing" | "reading" | "listening";
export const SKILLS: Skill[] = ["speaking", "writing", "reading", "listening"];

/** Which skill a part trains, from its kind (every exam's parts sort the same way). */
export const skillOf = (part: Part): Skill =>
  part.kind === "letter" ? "writing" : part.kind === "reading" ? "reading" : part.kind === "listening" ? "listening" : "speaking";

/** The items of a part, each with its own page; a self-intro is one page without items. */
export function itemsOf(part: Part): string[] {
  switch (part.kind) {
    case "photo": return part.topics.map((t) => t.key);
    case "plan": return part.tasks.map((t) => t.key);
    case "letter": return part.tasks.map((t) => t.key);
    case "reading":
    case "listening": return setsOf(part).map((_, i) => `set-${i + 1}`);
    default: return [];
  }
}

export const examHref = (home: string, exam: string, part?: string, item?: string) =>
  [`${home}/exam/${exam}`, part, item].filter(Boolean).join("/");

/** A part's title is "Speaking – part 2: describe a photo …"; a tile shows what comes after the colon. */
export function shortTitle(title: string | undefined, key: string): string {
  const short = title?.split(":").at(-1)?.trim() || key;
  return short.charAt(0).toLocaleUpperCase() + short.slice(1); // "jezelf voorstellen" → "Jezelf voorstellen"
}

/** A part's name on tiles and in the bar: its `short` name (1–3 words), else what its title says after the colon. */
export function partName(texts: ExamTexts | undefined, key: string): string {
  const t = texts?.parts[key] as { short?: string; title?: string } | undefined;
  return t?.short || shortTitle(t?.title, key);
}

