"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { loadSettings } from "@/lib/plan";
import { examOffer, examOpen, formatPrice, ownedProducts, type Product } from "@/lib/products";
import { ensureLearner } from "@/lib/supabase";
import { useCountExamStart } from "./RecordExamStart";

/**
 * The paid part of an exam training (docs/dtz.md, content/products/dtz-training.yaml). Without the exam's product (or
 * Plus of its language) every part opens its first `free_items` items; introducing yourself has no items and is
 * always free. The lock lives in the app: the tasks themselves are public (the DTZ pages show them to search
 * engines). What is sold is practising them: the voice, the clock, the checking and the practice exams.
 */

// What this learner owns, shared by the lists and items of one page. Asked again after a minute, so someone who
// just bought the pack and comes back to the training finds it open.
// null in `mine` means "could not tell": no answer within a few seconds (a bad connection). Then nothing is locked:
// better that someone practises a paid task once than that a buyer stares at "loading" forever.
const PATIENCE_MS = 8_000;
let owned: { at: number; mine: Promise<Set<string> | null> } | null = null;
function ownedOnce(base: string) {
  if (!owned || Date.now() - owned.at > 60_000) {
    const asked = ensureLearner(base)
      .then(() => ownedProducts())
      .catch(() => new Set<string>()); // an answer that failed: treated as owning nothing
    const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), PATIENCE_MS));
    owned = { at: Date.now(), mine: Promise.race([asked, late]) };
  }
  return owned.mine;
}

/** Forget what was asked, e.g. right after paying (components/ProductPage.tsx). */
export function forgetOwned() {
  owned = null;
}

export interface ExamAccess {
  /** Whether the item at this place in its part is locked. False until known, so owners never see a lock flash. */
  locked: (index: number) => boolean;
  /** Whether it is known yet; an item page waits for it before showing a paid item. */
  ready: boolean;
  offer: Product | null;
}

export function useExamAccess(exam: string): ExamAccess {
  const { edition } = useI18n();
  const offer = examOffer(edition, exam);
  const [open, setOpen] = useState<boolean | null>(offer ? null : true);
  useEffect(() => {
    if (!offer) return;
    let live = true;
    void ownedOnce(edition.base).then((mine) => live && setOpen(!mine || examOpen(edition, exam, mine)));
    return () => {
      live = false;
    };
  }, [edition, exam, offer]);
  return {
    locked: (index) => !!offer && open === false && index >= offer.free_items,
    ready: open !== null,
    offer,
  };
}

/** The small lock on a task in a list. */
export function LockMark({ shown }: { shown: boolean }) {
  const { dict } = useI18n();
  return shown ? <span className="exam-lock" title={dict.product.locked} aria-label={dict.product.locked}>🔒</span> : null;
}

/** Days from today to the exam date of the study plan (lib/plan.ts), if the learner gave one and it is still ahead. */
function daysToExam(exam: string): number | null {
  const date = loadSettings(exam)?.date;
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  const today = new Date();
  const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86_400_000);
  return days >= 0 ? days : null;
}

/**
 * What a locked task shows instead of itself: the pack, its price, and (when the study plan knows it) how far away
 * the exam is. It leads to the product's own page, where the learner reads what they get and pays.
 */
export function ExamOffer({ exam, offer }: { exam: string; offer: Product }) {
  const { dict, fill, lang, edition, home } = useI18n();
  const [days, setDays] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value (the plan on this device), unknown during server render
  useEffect(() => setDays(daysToExam(exam)), [exam]);
  // Seeing the offer counts in the funnel as its own row (part "offer"): how many hit the lock, before the product page.
  const countOffer = useCountExamStart(exam, "offer");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once per exam, not on every render of the counter
  useEffect(() => countOffer(), [exam]);
  const text = offer.texts[edition.base];
  const price = offer.prices[0];
  if (!text || !price) return null;
  return (
    <section className="card exam-offer">
      <span className="product-icon">{text.icon}</span>
      {days !== null && <strong>{days === 0 ? dict.product.examToday : fill(dict.product.examIn, { days })}</strong>}
      <p>{dict.product.lockedLine}</p>
      <p>
        <strong>{text.title}</strong> · {formatPrice(price, lang)} {price.interval ? "" : dict.product.once}
      </p>
      <Link className="cta" href={`${home}/p/${offer.slug}`}>
        {dict.product.seeOffer} <span className="arrow">→</span>
      </Link>
    </section>
  );
}
