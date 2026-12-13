"use client";

import { useCallback, useEffect, useState } from "react";
import { type Exam, type ExamTexts, itemsOf, type Part, SKILLS, skillOf } from "./exam";

/**
 * What the learner has done of an exam training, on this device: a photo practised, a letter checked, a set or one
 * of its sections answered. It puts a ✓ in the lists and tells the exam's home what comes next, so nobody has to
 * choose where to begin (docs/ux.md).
 */
const storeKey = (exam: string) => `qissio.done.${exam}`;
export const doneId = (part: string, item?: string) => (item ? `${part}/${item}` : part);

function load(exam: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(storeKey(exam)) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function markDone(exam: string, part: string, item?: string) {
  const done = load(exam).add(doneId(part, item));
  try {
    localStorage.setItem(storeKey(exam), JSON.stringify([...done]));
  } catch {
    // Private windows can refuse storage: then there is simply no ✓.
  }
}

/** What is done (empty until read in the browser), and a way to add to it. */
export function useDone(exam: string) {
  const [done, setDone] = useState<Set<string>>(new Set());
  // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only storage, unknown during server render
  useEffect(() => setDone(load(exam)), [exam]);
  const mark = useCallback((part: string, item?: string) => {
    markDone(exam, part, item);
    setDone(load(exam));
  }, [exam]);
  return { done, mark };
}

/** The parts in the order of the exam: speaking, writing, reading, listening. */
export const partsInOrder = (exam: Exam): Part[] => SKILLS.flatMap((s) => exam.parts.filter((p) => skillOf(p) === s));

/** A part's items that are done, and how many it has; introducing yourself counts as one. */
export function progressOf(part: Part, done: Set<string>) {
  const items = itemsOf(part);
  if (!items.length) return { done: done.has(part.key) ? 1 : 0, total: 1 };
  return { done: items.filter((i) => done.has(doneId(part.key, i))).length, total: items.length };
}

/**
 * The one thing to do next: every part once, in the exam's order, then every part a second time, and so on.
 * Introducing yourself starts with a form of a dozen questions, so it comes after the others have had their first
 * turn: nobody's first minute is a form. What is locked is passed over. Null when everything open is done.
 */
export function nextStep(exam: Exam, done: Set<string>, locked: (index: number) => boolean): { part: Part; item?: string } | null {
  let best: { part: Part; item?: string; turn: number } | null = null;
  for (const part of partsInOrder(exam)) {
    const items = itemsOf(part);
    const count = progressOf(part, done).done;
    const item = items.find((i, n) => !locked(n) && !done.has(doneId(part.key, i)));
    if (items.length ? !item : count > 0) continue;
    const turn = items.length ? count : 0.5;
    if (!best || turn < best.turn) best = { part, item, turn };
  }
  return best;
}

/** An item's name in the learner's language (a photo, a task); a set has none of its own. */
export function itemName(texts: ExamTexts, part: Part, item: string | undefined): string | null {
  if (!item) return null;
  const T = texts.parts[part.key] as { topics?: Record<string, { title: string }>; tasks?: Record<string, { title: string }> };
  return (T.topics ?? T.tasks)?.[item]?.title ?? null;
}
