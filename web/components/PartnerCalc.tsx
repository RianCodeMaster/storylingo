"use client";

import { useEffect, useState } from "react";

/**
 * The example on the partner page (app/(hub)/partners): slide the number of students with Plus and see what that
 * brings in per month and per year. Only arithmetic: the share per student comes from the page (texts.ts).
 */
export function PartnerCalc(props: {
  shareCents: number;
  currency: string;
  lang: string;
  t: { label: string; month: string; year: string; note: string };
}) {
  const [students, setStudents] = useState(30);
  const money = (cents: number) =>
    new Intl.NumberFormat(props.lang, { style: "currency", currency: props.currency.toUpperCase(), maximumFractionDigits: 0 })
      .format(cents / 100);
  return (
    <div className="card partner-calc">
      <label>
        <span className="small muted">{props.t.label}</span>
        <strong className="partner-calc-n">{students}</strong>
        <input type="range" min={5} max={200} step={5} value={students} onChange={(e) => setStudents(+e.target.value)} />
      </label>
      <p className="partner-calc-sum">
        <strong>{money(students * props.shareCents)}</strong> <span className="muted">{props.t.month}</span>
      </p>
      <p className="muted">
        {money(students * props.shareCents * 12)} {props.t.year}
      </p>
      <p className="small muted">{props.t.note}</p>
    </div>
  );
}

/** The hub layout guesses the language from the browser; a partner page may show another (?lang=…). */
export function PageLanguage({ lang, dir, script }: { lang: string; dir: string; script: string }) {
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = dir;
    html.dataset.script = script;
  }, [lang, dir, script]);
  return null;
}

/** The page's language, switchable: the same page with ?lang=…. */
export function LangLinks(props: { langs: { code: string; name: string }[]; current: string; path: string }) {
  return (
    <nav className="partner-langs small">
      {props.langs.map((l) => (
        <a key={l.code} href={`${props.path}?lang=${l.code}`} lang={l.code} aria-current={l.code === props.current ? "true" : undefined}>
          {l.name}
        </a>
      ))}
    </nav>
  );
}
