"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loginHref, logOut } from "@/lib/account";
import { siblingsOf } from "@/lib/editions";
import { EXAMS, examHref, examsOf } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { LANGUAGES } from "@/lib/locales";
import { myPartner } from "@/lib/partners";
import { supabase } from "@/lib/supabase";

type Item = { icon: string; label: string; href?: string; run?: () => void };

/**
 * The app's one menu, behind ☰ where people know it from other apps, so a page itself only holds its exercise.
 * On an exam page (`examId`) it starts with that exam's parts and plan. On the start screen (`start`), which already
 * lists the parts of the app, it holds what is left: the account and the language of the app. Whoever is not signed
 * in finds "Log in" there; whoever is, their account, their partner overview (if any) and "Log out".
 * A tap outside or Escape closes it.
 */
export default function AppMenu({ examId, start = false }: { examId?: string; start?: boolean }) {
  const { dict, home, edition } = useI18n();
  const [open, setOpen] = useState(false);
  const exam = examId ? EXAMS[examId] : undefined;
  const [signedIn, setSignedIn] = useState(false);
  const [partner, setPartner] = useState(false);

  // Asked when the menu opens: most visits never open it. From the browser's own session, so it is there at once.
  useEffect(() => {
    if (!open) return;
    void (async () => {
      const { data } = await supabase().auth.getSession();
      const known = !!data.session && !data.session.user.is_anonymous;
      setSignedIn(known);
      if (known) setPartner(!!(await myPartner()));
    })();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  /** Another language of the app: their progress stays with this one, so they are asked first. */
  function switchTo(slug: string) {
    // A full load on purpose: another edition has its own layout, language and direction.
    if (window.confirm(dict.language.keepsProgress)) window.location.assign(new URL(`/${slug}`, window.location.origin));
  }

  const account: Item[] = signedIn
    ? [
        { icon: "👤", label: dict.account.title, href: `${home}/account` },
        ...(partner ? [{ icon: "🤝", label: dict.partners.dash.title, href: `/partners/dashboard?lang=${edition.base}` }] : []),
        { icon: "🚪", label: dict.account.logout, run: () => void logOut().then(() => window.location.assign(loginHref(edition.base))) },
      ]
    : [{ icon: "👤", label: dict.account.login, href: loginHref(edition.base) }];
  const parts: Item[] = [
    { icon: "📖", label: dict.tiles.stories, href: `${home}/stories` },
    { icon: "💬", label: dict.phrases.title, href: `${home}/phrases` },
    { icon: "🔤", label: dict.vocab.title, href: `${home}/words` },
    ...(edition.videos.length ? [{ icon: "🎬", label: dict.videos.title, href: `${home}/videos` }] : []),
  ];
  const items: Item[] = start
    ? [
        ...account,
        ...siblingsOf(edition)
          .filter((e) => e.slug !== edition.slug)
          .map((e) => ({ icon: "🌐", label: LANGUAGES[e.base]?.name ?? e.base, run: () => switchTo(e.slug) })),
        { icon: "🌍", label: dict.landing.other, href: "/?choose=1" },
      ]
    : exam
      ? [
          { icon: "🎓", label: dict.exam.allParts, href: examHref(home, exam.id) },
          ...(exam.plan ? [{ icon: "📅", label: dict.exam.planAndReminders, href: `${examHref(home, exam.id)}/plan` }] : []),
          ...parts,
          ...account,
        ]
      : [
          { icon: "🏠", label: dict.nav.home, href: home },
          ...parts,
          ...examsOf(edition).map((e) => ({ icon: "🎓", label: e.texts[edition.base].name, href: examHref(home, e.id) })),
          ...account,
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
            {items.map((l) => {
              const inside = (
                <>
                  <span aria-hidden>{l.icon}</span> {l.label}
                </>
              );
              return l.href ? (
                <Link key={l.label} href={l.href} onClick={() => setOpen(false)}>{inside}</Link>
              ) : (
                <button key={l.label} type="button" onClick={l.run}>{inside}</button>
              );
            })}
          </nav>
        </>
      )}
    </div>
  );
}
