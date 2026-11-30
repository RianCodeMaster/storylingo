import type { Exam } from "./exam";

/**
 * The study plan by exam date (docs/dtz.md, the exam file's `plan`): from the exam date and the hours a week, which
 * phase the learner is in and what this week holds: minutes for the basics (words, phrases, stories) and the exam
 * parts to train this week, in turn so every part comes round. Pure: today is passed in. The learner's choices and
 * ticks stay on this device.
 */

export interface PlanSettings {
  date: string; // the exam date, YYYY-MM-DD
  hours: number; // per week
}

export type Basic = "words" | "phrases" | "stories";

export interface WeekPlan {
  weeksLeft: number; // 0: the exam is today or past
  phase: string; // base, train, final
  week: string; // the Monday of this week (YYYY-MM-DD): ticks are kept per week
  basics: { key: Basic; minutes: number }[];
  parts: { key: string; minutes: number }[];
}

const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Midnight UTC of a local calendar day, so day counts do not drift with time zones or summer time. */
const dayOf = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());

export function weekPlan(exam: Exam, settings: PlanSettings, today: Date): WeekPlan | null {
  const plan = exam.plan;
  if (!plan) return null;
  const now = dayOf(today);
  const [y, m, d] = settings.date.split("-").map(Number);
  const examDay = Date.UTC(y, m - 1, d);
  const weeksLeft = Math.max(0, Math.ceil((examDay - now) / (7 * DAY)));
  const phase = plan.phases.find((p) => weeksLeft > p.weeks) ?? plan.phases[plan.phases.length - 1];
  // Monday of this week (getUTCDay: 0 is Sunday).
  const weekday = (new Date(now).getUTCDay() + 6) % 7;
  const monday = now - weekday * DAY;
  const total = settings.hours * 60;
  const basicsTime = Math.round((total * phase.basics) / 100);
  const basics = (Object.entries(plan.basics) as [Basic, number][]).map(([key, share]) => ({
    key,
    minutes: Math.round((basicsTime * share) / 100),
  }));
  // The parts of this week, in turn: week n starts where week n-1 stopped.
  const n = Math.min(phase.parts, exam.parts.length);
  const index = Math.floor(monday / (7 * DAY));
  const start = (index * n) % exam.parts.length;
  const chosen = Array.from({ length: n }, (_, i) => exam.parts[(start + i) % exam.parts.length].key);
  const partMinutes = n ? Math.round((total - basicsTime) / n) : 0;
  return {
    weeksLeft,
    phase: phase.key,
    week: iso(new Date(monday)),
    basics,
    parts: chosen.map((key) => ({ key, minutes: partMinutes })),
  };
}

// Settings and ticks stay on this device, per exam.
const settingsKey = (exam: string) => `qissio.plan.${exam}`;
const ticksKey = (exam: string, week: string) => `qissio.plan.${exam}.${week}`;

export function loadSettings(exam: string): PlanSettings | null {
  try {
    const raw = localStorage.getItem(settingsKey(exam));
    return raw ? (JSON.parse(raw) as PlanSettings) : null;
  } catch {
    return null;
  }
}

export function saveSettings(exam: string, settings: PlanSettings | null) {
  try {
    if (settings) localStorage.setItem(settingsKey(exam), JSON.stringify(settings));
    else localStorage.removeItem(settingsKey(exam));
  } catch {}
}

export function loadTicks(exam: string, week: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(ticksKey(exam, week)) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function saveTicks(exam: string, week: string, ticks: string[]) {
  try {
    localStorage.setItem(ticksKey(exam, week), JSON.stringify(ticks));
  } catch {}
}
