"use client";

import Link from "next/link";

/**
 * One line of a list on the exam pages: an icon, a name, a few words, and at the end what state it is in (✓ done,
 * 🔒 in the pack, otherwise an arrow). The whole line is the button, as in the settings of a phone.
 */
export default function ExamRow({ icon, title, sub, done = false, locked = false, main = false, count = 0, href, onClick }: {
  icon: string;
  title: string;
  sub?: string;
  done?: boolean;
  locked?: boolean;
  count?: number; // how many wait here: a red badge, as on an app icon
  main?: boolean; // the one thing to do next: in color
  href?: string;
  onClick?: () => void;
}) {
  const inside = (
    <>
      <span className="exam-row-icon" aria-hidden>{icon}</span>
      <span className="exam-row-text">
        <strong>{title}</strong>
        {sub && <span className={main ? "small" : "small muted"}>{sub}</span>}
      </span>
      {count > 0 && <span className="exam-row-count">{count}</span>}
      {done ? <span className="exam-row-done" aria-label="✓">✓</span> : locked ? <span aria-hidden>🔒</span> : <span className="arrow muted" aria-hidden>→</span>}
    </>
  );
  return href ? (
    <Link href={href} className={main ? "exam-row exam-next" : "exam-row"}>{inside}</Link>
  ) : (
    <button type="button" className="exam-row" onClick={onClick}>{inside}</button>
  );
}
