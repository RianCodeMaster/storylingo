"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import AppMenu from "./AppMenu";
import { Brand } from "./Brand";

/**
 * The bar above every page below the start screen: one way back and the page's name. Back is the start screen,
 * unless a page sits deeper (an exam's part goes back to the exam, an item to its part): always one level up.
 * On the other side ☰: everything that is not the exercise itself (docs/ux.md); on an exam page (`exam`) with
 * that exam's parts and plan.
 */
export default function TopBar({ title, back, exam }: { title: string; back?: string; exam?: string }) {
  const { dict, home } = useI18n();
  return (
    <header className="topbar">
      <Link href={back ?? home} className="topbar-back" aria-label={dict.nav.home}>
        <span className="arrow">←</span>
      </Link>
      <h1>{title}</h1>
      <Brand small />
      <AppMenu examId={exam} />
    </header>
  );
}
