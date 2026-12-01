"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

/**
 * The bar above every page below the start screen: one way back and the page's name. Back is the start screen,
 * unless a page sits deeper (an exam's part goes back to the exam, an item to its part): always one level up.
 * Exam pages add 📅 on the right: the study plan, one tap away (docs/ux.md).
 */
export default function TopBar({ title, back, plan }: { title: string; back?: string; plan?: string }) {
  const { dict, home } = useI18n();
  return (
    <header className="topbar">
      <Link href={back ?? home} className="topbar-back" aria-label={dict.nav.home}>
        <span className="arrow">←</span>
      </Link>
      <h1>{title}</h1>
      {/* Exam pages: the study plan is always one tap away. */}
      {plan && (
        <Link href={plan} className="topbar-plan" aria-label={dict.plan.title}>
          📅
        </Link>
      )}
    </header>
  );
}
