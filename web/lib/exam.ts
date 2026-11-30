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
export interface SelfIntroPart {
  key: string;
  kind: "self-intro";
  keywords: string[];
  fields: Field[];
  lines: Line[];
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
export type Part = SelfIntroPart | PhotoPart | PlanPart;

export interface SelfIntroTexts {
  title: string;
  intro: string;
  keywords: string;
  fields: Record<string, { label: string; help?: string }>;
  options: Record<string, Record<string, string>>;
  lines: Record<string, string>;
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
export type PartTexts = SelfIntroTexts | PhotoTexts | PlanTexts;
export interface ExamTexts {
  name: string;
  intro: string;
  and: string;
  parts: Record<string, PartTexts>;
}
export interface Exam {
  id: string;
  target: string;
  level: string;
  and: string;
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
  return `${items.slice(0, -1).join(", ")}${and}${items.at(-1)}`;
}

export interface PersonalLine {
  key: string;
  text: string; // in the target language, to practise
  meaning: string; // in the base language, to understand
}

/**
 * The learner's own text: every line whose `when` holds, with the answers filled in. In the German the options
 * sound as their `say` ("aus dem Irak"), in the meaning as the base language's name for them ("العراق"); typed
 * answers stay as typed in both.
 */
export function compose(exam: Exam, part: SelfIntroPart, base: string, answers: Answers): PersonalLine[] {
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
  const holds = (line: Line) =>
    Object.entries(line.when).every(([name, want]) =>
      want === "filled" ? filled(answers[name]) : answers[name] === want,
    );
  const fill = (template: string, inTarget: boolean) =>
    template.replace(/\{(\w+)\}/g, (_, key: string) => value(key, inTarget));
  return part.lines.filter(holds).map((line) => ({
    key: line.key,
    text: fill(line.text, true),
    meaning: fill(texts.lines[line.key] ?? "", false),
  }));
}

/** Where a photo part's picture is served (made by `py exams.py pictures` into web/public/exams/). */
export const photoUrl = (exam: Exam, topic: Topic) => `/exams/${exam.id}/${topic.key}.webp`;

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
