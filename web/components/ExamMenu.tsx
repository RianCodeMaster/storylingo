"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EXAMS, examHref } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";

/**
 * The menu of the exam pages, behind ☰ where people know it from other apps: all parts, the study plan with the
 * reminders, the basics (stories, phrases, words) and the account. So the pages themselves only hold the exercise.
 * A tap outside or Escape closes it.
 */
export default function ExamMenu({ examId }: { examId: string }) {
  const { dict, home } = useI18n();
  const [open, setOpen] = useState(false);
  const exam = EXAMS[examId];

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const links = [
    { href: examHref(home, examId), icon: "🎓", label: dict.exam.allParts },
    ...(exam?.plan ? [{ href: `${examHref(home, examId)}/plan`, icon: "📅", label: dict.exam.planAndReminders }] : []),
    { href: `${home}/stories`, icon: "📖", label: dict.plan.basics.stories },
    { href: `${home}/phrases`, icon: "💬", label: dict.plan.basics.phrases },
    { href: `${home}/words`, icon: "🔤", label: dict.plan.basics.words },
    { href: `${home}/account`, icon: "👤", label: dict.account.title },
  ];
  return (
    <div className="exam-menu">
      <button
        type="button"
        className="topbar-menu"
        aria-label={dict.exam.menu}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "✕" : "☰"}
      </button>
      {open && (
        <>
          <div className="exam-menu-shade" onClick={() => setOpen(false)} aria-hidden />
          <nav className="exam-menu-list">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
                <span aria-hidden>{l.icon}</span> {l.label}
              </Link>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
