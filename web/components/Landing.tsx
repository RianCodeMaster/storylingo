"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Brand } from "@/components/Brand";
import { LoginButton } from "@/components/LoginButton";
import { loginHref } from "@/lib/account";

/**
 * qissio.com itself (app/(hub)/page.tsx): first the two choices that decide everything (the language you speak, the
 * language you want to learn) with one big button, beside a piece of a real story in that language; then how it works,
 * stories, why it works, the plans, the partner program and the questions. The page opens in
 * the language the visitor's browser suggests; choosing another "I speak" switches the page to that language at once.
 * Everything comes in as data (editions, texts per base language), so a new edition or base language needs no change.
 */

export interface LandingEdition {
  slug: string;
  base: string;
  target: string;
  name: string;
  tagline: string;
  color: string;
  plus: {
    href: string;
    month: string;
    year: string;
    save: number;
    /** During a launch price: the normal prices (struck through) and the offer in one sentence. */
    monthWas: string | null;
    yearWas: string | null;
    offer: string | null;
    text: string;
    perks: string[];
  } | null;
  free: { stories: number; phrases: number; words: number } | null;
  /** A piece of a real story, as the app shows it. */
  sample: { title: string; level: string; cover: string; text: string; translation: string; words: { text: string; gloss: string }[] } | null;
  stories: { slug: string; title: string; level: string; summary: string | null; cover: string }[];
}

export interface LandingTexts {
  baseName: string; // the base language in itself ("العربية")
  dir: "ltr" | "rtl";
  script: string;
  target: Record<string, string>; // the languages learned, in this base language ("الألمانية")
  t: {
    h1: string;
    sub: string;
    speak: string;
    learn: string;
    start: string;
    free: string;
    plans: string;
    howTitle: string;
    steps: string[];
    plansTitle: string;
    freeTitle: string;
    freePerks: string[];
    plusLine: string;
    plusBadge: string;
    perMonth: string;
    perYear: string;
    save: string;
    plusCta: string;
    faqTitle: string;
    faq: { q: string; a: string }[];
    editionsTitle: string;
    teachersLink: string;
    storiesTitle: string;
  };
  login: string;
  account: string;
  allStories: string;
  partners: { badge: string; title: string };
  legal: { terms: string; privacy: string };
  why: string;
  method: string;
  principles: { title: string; line: string; term: string }[];
}

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? `{${key}}`));

export function Landing(props: {
  editions: LandingEdition[];
  texts: Record<string, LandingTexts>;
  initialBase: string;
  query: string; // campaign parameters to carry on (utm_…), without the leading "?"
}) {
  const router = useRouter();
  const bases = useMemo(() => [...new Set(props.editions.map((e) => e.base))], [props.editions]);
  const [base, setBase] = useState(bases.includes(props.initialBase) ? props.initialBase : bases[0]);
  const targets = props.editions.filter((e) => e.base === base).map((e) => e.target);
  const [target, setTarget] = useState(targets[0]);
  const edition = props.editions.find((e) => e.base === base && e.target === target) ?? props.editions.find((e) => e.base === base)!;
  const L = props.texts[base];

  // Another "I speak": the page follows (language, direction, script), and the language learned stays if it exists.
  useEffect(() => {
    const html = document.documentElement;
    html.lang = base;
    html.dir = L.dir;
    html.dataset.script = L.script;
    html.style.setProperty("--primary", edition.color);
  }, [base, L, edition.color]);

  const chooseBase = (next: string) => {
    setBase(next);
    const has = props.editions.some((e) => e.base === next && e.target === target);
    if (!has) setTarget(props.editions.find((e) => e.base === next)!.target);
  };

  // The edition's own welcome, past its language question (answered here); campaign parameters go along.
  const start = () => {
    const params = new URLSearchParams(props.query);
    params.delete("choose");
    params.set("step", "level");
    router.push(`/${edition.slug}?${params}`);
  };
  const toTop = () => document.getElementById("choose")?.scrollIntoView({ behavior: "smooth" });

  const arrow = L.dir === "rtl" ? "←" : "→";

  return (
    <main className="front">
      <header className="front-top">
        <Brand />
        <nav className="front-nav">
          <a href="#how">{L.t.howTitle}</a>
          <a href="#plans">{L.t.plans}</a>
          <a href={`/partners?lang=${base}`}>{L.partners.badge}</a>
        </nav>
        <LoginButton base={base} login={L.login} account={L.account} />
      </header>

      <section id="choose" className="front-hero">
        <div className="front-hero-text">
          <h1>{L.t.h1}</h1>
          <p className="front-sub">{L.t.sub}</p>
          <div className="front-choose">
            <div className="pair">
              <label>
                <span className="small muted">{L.t.speak}</span>
                <select value={base} onChange={(e) => chooseBase(e.target.value)}>
                  {bases.map((b) => (
                    <option key={b} value={b}>
                      {props.texts[b].baseName}
                    </option>
                  ))}
                </select>
              </label>
              <span className="pair-arrow" aria-hidden>{arrow}</span>
              <label>
                <span className="small muted">{L.t.learn}</span>
                <select value={target} onChange={(e) => setTarget(e.target.value)}>
                  {targets.map((t) => (
                    <option key={t} value={t}>
                      {L.target[t] ?? t}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button type="button" className="cta cta-big" onClick={start}>
              {L.t.start}
            </button>
            <p className="small muted center">{L.t.free}</p>
          </div>
        </div>
        {edition.sample && (
          <figure className="front-sample" key={edition.slug}>
            <Image src={edition.sample.cover} alt={edition.sample.title} width={1152} height={896} preload
                   sizes="(max-width: 860px) 92vw, 540px" />
            <figcaption>
              <span className="front-say" lang={edition.target} dir="ltr">{edition.sample.text}</span>
              <span className="muted">{edition.sample.translation}</span>
              <span className="front-words">
                {edition.sample.words.map((w) => (
                  <span key={w.text}><b lang={edition.target} dir="ltr">{w.text}</b> {w.gloss}</span>
                ))}
              </span>
            </figcaption>
          </figure>
        )}
      </section>

      <section id="how">
        <h2>{L.t.howTitle}</h2>
        <ol className="front-steps">
          {L.t.steps.map((s, i) => (
            <li key={s}>
              <span className="front-number" aria-hidden>{i + 1}</span>
              <p>{s}</p>
            </li>
          ))}
        </ol>
      </section>

      {edition.stories.length > 0 && (
        <section>
          <div className="front-head">
            <h2>{L.t.storiesTitle}</h2>
            <a href={`/${edition.slug}/read`}>{L.allStories} {arrow}</a>
          </div>
          <div className="front-stories">
            {edition.stories.map((s) => (
              <a key={s.slug} href={`/${edition.slug}/read/${s.slug}`}>
                <Image src={s.cover} alt="" width={1152} height={896} sizes="(max-width: 860px) 70vw, 340px" />
                <span className="front-level">{s.level}</span>
                <strong lang={edition.target} dir="ltr">{s.title}</strong>
                {s.summary && <span className="small muted">{s.summary}</span>}
              </a>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>{L.why}</h2>
        <p className="muted">{L.method}</p>
        <dl className="front-why">
          {L.principles.map((p) => (
            <div key={p.title}>
              <dt>{p.title}</dt>
              <dd>{p.line}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="plans">
        <h2>{L.t.plansTitle}</h2>
        <div className="plans">
          <div className="card plan">
            <h3>{L.t.freeTitle}</h3>
            <p className="plan-price">0 €</p>
            {edition.free && (
              <ul>
                {L.t.freePerks.map((p) => (
                  <li key={p}>{fill(p, edition.free!)}</li>
                ))}
              </ul>
            )}
          </div>
          {edition.plus && (
            <div className="card plan plan-plus">
              <p className="plan-badge">✨ {L.t.plusBadge}</p>
              <h3>⭐ Plus</h3>
              <p className="plan-price">
                {edition.plus.monthWas && <s className="price-was">{edition.plus.monthWas}</s>} {edition.plus.month}{" "}
                <span className="small muted">{L.t.perMonth}</span>
              </p>
              <p className="small muted">
                {edition.plus.yearWas && <s className="price-was">{edition.plus.yearWas}</s>}{" "}
                {fill(L.t.perYear, { price: edition.plus.year })}
                {edition.plus.save > 0 && <span className="plan-save"> {fill(L.t.save, { pct: edition.plus.save })}</span>}
              </p>
              {edition.plus.offer && <p className="plan-offer">{edition.plus.offer}</p>}
              <p className="plan-line">{edition.plus.text || L.t.plusLine}</p>
              <ul className="plan-perks">
                {edition.plus.perks.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <a className="cta plan-cta" href={edition.plus.href}>
                {L.t.plusCta} {arrow}
              </a>
            </div>
          )}
        </div>
      </section>

      <a className="front-teachers" href={`/partners?lang=${base}`}>
        <span className="partner-badge small">{L.partners.badge}</span>
        <strong>{L.partners.title}</strong>
        <span className="front-more">{L.t.teachersLink} {arrow}</span>
      </a>

      <section className="front-faq">
        <h2>{L.t.faqTitle}</h2>
        {L.t.faq.map((f) => (
          <details key={f.q} className="faq">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <section className="front-last">
        <h2>{L.t.h1}</h2>
        <button type="button" className="cta cta-big" onClick={toTop}>{L.t.start}</button>
      </section>

      <footer className="front-foot">
        <div>
          <h3>{L.t.editionsTitle}</h3>
          {props.editions.map((e) => (
            <a key={e.slug} href={`/${e.slug}`} lang={e.base} dir={props.texts[e.base].dir}>{e.name}</a>
          ))}
        </div>
        <div>
          <h3>Qissio</h3>
          <a href={loginHref(base)}>{L.login}</a>
          <a href={`/partners?lang=${base}`}>{L.t.teachersLink}</a>
          <Link href={`/${edition.slug}/terms`}>{L.legal.terms}</Link>
          <Link href={`/${edition.slug}/privacy`}>{L.legal.privacy}</Link>
        </div>
        <div>
          <h3 aria-hidden>🌐</h3>
          {bases.map((b) => <a key={b} href={`/?lang=${b}`} lang={b}>{props.texts[b].baseName}</a>)}
        </div>
      </footer>
    </main>
  );
}
