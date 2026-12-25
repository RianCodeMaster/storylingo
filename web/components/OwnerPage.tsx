"use client";

import { useCallback, useEffect, useState } from "react";
import { logOut } from "@/lib/account";
import { EDITIONS } from "@/lib/editions";
import type { GiftLength, OwnerAction, OwnerOverview } from "@/lib/owner";
import { PRODUCTS } from "@/lib/products";
import { supabase } from "@/lib/supabase";
import Fold from "./Fold";
import { LoginForm, type LoginTexts } from "./LoginForm";

type Tab = "learners" | "partners" | "purchases" | "visitors" | "feedback";
type State = { kind: "loading" | "login" | "denied" | "failed" } | { kind: "ready"; data: OwnerOverview };

const PERIODS = [
  { days: 7, label: "7 dagen" },
  { days: 30, label: "30 dagen" },
  { days: 0, label: "Alles" },
];

const day = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("nl", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)) : "nooit";
const moment = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("nl", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "nooit";
const money = (cents: number | null, currency: string | null) =>
  cents === null ? "" : new Intl.NumberFormat("nl", { style: "currency", currency: (currency ?? "eur").toUpperCase() }).format(cents / 100);
const product = (slug: string) => PRODUCTS[slug]?.texts.nl?.title ?? slug;
const language = new Intl.DisplayNames("nl", { type: "language" });
/** "Arabisch → Duits": from which language, to which. */
const edition = (slug: string | null) =>
  slug && EDITIONS[slug] ? `${language.of(EDITIONS[slug].base)} → ${language.of(EDITIONS[slug].target)}` : (slug ?? "");
const STATUS: Record<string, string> = { active: "actief", expired: "verlopen", cancelled: "opgezegd", refunded: "terugbetaald" };
const SOURCE: Record<string, string> = { stripe: "betaald", gift: "cadeau", manual: "met de hand", trial: "proef" };

/** The server, as whoever is signed in; null: nobody is. */
async function call(path: string, init?: RequestInit): Promise<Response | null> {
  const { data } = await supabase().auth.getSession();
  if (!data.session) return null;
  return fetch(path, { ...init, headers: { authorization: `Bearer ${data.session.access_token}` } });
}

async function ask(days: number): Promise<State> {
  const response = await call(`/api/beheer?days=${days}`);
  if (!response) return { kind: "login" };
  if (response.status === 401) {
    // Signed in too long ago: this page asks for a new code (lib/owner.ts). Sign out first, or the form would see the
    // old session and think there is nothing to do.
    if ((await response.json()).error === "login-again") await logOut();
    return { kind: "login" };
  }
  if (response.status === 403) return { kind: "denied" };
  if (!response.ok) return { kind: "failed" };
  return { kind: "ready", data: await response.json() };
}

/**
 * The owner's page: four lists, one at a time, and two buttons (give Plus, a teacher's video page public). The server
 * decides who may do anything (app/api/beheer); this page only shows what it gets, or the login.
 */
export default function OwnerPage({ login }: { login: LoginTexts }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [tab, setTab] = useState<Tab>("learners");
  const [days, setDays] = useState(30);

  const load = useCallback((period: number) => ask(period).catch((): State => ({ kind: "failed" })).then(setState), []);
  useEffect(() => {
    void load(30);
  }, [load]);

  /** Do one thing, then show the lists as the database has them. */
  const act = async (action: OwnerAction) => {
    const response = await call("/api/beheer", { method: "POST", body: JSON.stringify(action) }).catch(() => null);
    if (!response?.ok) window.alert("Dat is niet gelukt. Laad de pagina opnieuw en probeer het nog eens.");
    await load(days);
  };

  if (state.kind === "loading") return <p className="muted center">Laden…</p>;
  if (state.kind === "login")
    return (
      <>
        <h1>Beheer</h1>
        <LoginForm t={login} base="nl" onDone={() => load(days)} />
      </>
    );
  if (state.kind !== "ready")
    return (
      <>
        <h1>Beheer</h1>
        <div className="card">
          <p>{state.kind === "denied" ? "Dit account heeft geen toegang tot beheer." : "Laden is niet gelukt. Probeer het zo nog eens."}</p>
          {state.kind === "denied" ? (
            <button onClick={() => void logOut().then(() => setState({ kind: "login" }))}>Inloggen met een ander adres</button>
          ) : (
            <button onClick={() => void load(days)}>Opnieuw</button>
          )}
        </div>
      </>
    );

  const { learners, partners, purchases, visitors, feedback } = state.data;
  const tabs: { id: Tab; label: string }[] = [
    { id: "learners", label: `Leerlingen (${learners.length})` },
    { id: "partners", label: `Partners (${partners.length})` },
    { id: "purchases", label: `Aankopen (${purchases.length})` },
    { id: "visitors", label: `Bezoekers (${visitors.reduce((n, v) => n + v.came, 0)})` },
    { id: "feedback", label: `Spel-feedback (${feedback.length})` },
  ];
  return (
    <>
      <header className="partner-top">
        <h1>Beheer</h1>
        <button className="link muted" onClick={() => void logOut().then(() => setState({ kind: "login" }))}>Uitloggen</button>
      </header>
      <nav className="topic-chips" aria-label="Lijsten">
        {tabs.map((t) => (
          <button key={t.id} aria-pressed={tab === t.id} className={tab === t.id ? "chosen-level" : ""} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "learners" && (
        <List empty="Nog geen leerlingen met een e-mailadres.">
          {learners.map((l) => (
            <Row key={l.id} title={l.email ?? "onbekend"} mark={l.products.map(product).join(", ")}>
              <p>Laatst gezien {moment(l.seen)}{l.signedIn && ` · laatst ingelogd ${moment(l.signedIn)}`}</p>
              <p>
                {l.account ? "Account sinds" : "Geen account, wel herinneringen, sinds"} {day(l.since)}
                {l.tips && " · wil tips per mail"}
                {l.examDate && ` · examen op ${day(l.examDate)}`}
              </p>
              <p>
                {l.editions.map((e) => `${edition(e.edition)} ${e.level}${e.campaign ? ` (via ${e.campaign})` : ""}`).join(", ") || "Nog geen taal gekozen"}
                {` · ${l.stories} ${l.stories === 1 ? "verhaal" : "verhalen"} af · ${l.examParts} ${l.examParts === 1 ? "examendeel" : "examendelen"} geopend`}
              </p>
              {l.partner && <p>Leerling van {l.partner}</p>}
              {l.account && <GivePlus onGive={(p, length) => act({ do: "give", user: l.id, product: p, length })} />}
            </Row>
          ))}
        </List>
      )}

      {tab === "partners" && (
        <List empty="Nog geen partners. Zodra iemand zich aanmeldt, staat hij hier.">
          {partners.map((p) => (
            <Row key={p.code} title={p.name} mark={p.due > 0 ? `${money(p.due, p.currency)} uit te betalen` : ""}>
              <p>{p.email} · qissio.com/v/{p.code} · {edition(p.edition)} · sinds {day(p.since)}</p>
              <p>Verdiend tot nu toe: {money(p.earned, p.currency)} · {p.approved ? "uitbetalen goedgekeurd" : "uitbetalen nog niet goedgekeurd"}</p>
              <p>{p.payout ?? "Nog geen uitbetaalgegevens ingevuld"}</p>
              {p.videos.length > 0 && (
                <Fold title={`Videopagina (${p.videosApproved ? "openbaar" : "wacht op jou"})`}>
                  <ul className="partner-list">
                    {p.videos.map((v) => (
                      <li key={v.id}><a href={`https://youtu.be/${v.id}`} target="_blank" rel="noreferrer">{v.title}</a></li>
                    ))}
                  </ul>
                  {p.videosApproved && <a href={`/${p.edition}/teacher/${p.code}`}>Pagina bekijken</a>}
                  <button className="secondary" onClick={() => void act({ do: "videos", code: p.code, public: !p.videosApproved })}>
                    {p.videosApproved ? "Niet meer tonen" : "Bekeken en goed: openbaar maken"}
                  </button>
                </Fold>
              )}
              <Fold title={`Leerlingen (${p.students.length})`}>
                {p.students.length === 0 && <p className="muted">Nog geen leerlingen.</p>}
                <ul className="partner-list">
                  {p.students.map((s) => (
                    <li key={s.id}>
                      <span>{s.email ?? "Via de link, zonder account"}</span>
                      <span className="small muted">
                        {s.joined ? `begonnen ${day(s.joined)} · laatst gezien ${moment(s.seen)}` : "toegevoegd, nog niet begonnen"}
                        {s.products.length > 0 && ` · ${s.products.map(product).join(", ")}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </Fold>
            </Row>
          ))}
        </List>
      )}

      {tab === "purchases" && (
        <List empty="Nog geen aankopen.">
          {purchases.map((p) => (
            <Row key={p.id} title={product(p.product)} mark={money(p.amount, p.currency)}>
              <p>{p.who}</p>
              <p>
                {day(p.at)} · {SOURCE[p.source] ?? p.source} · {STATUS[p.status] ?? p.status}
                {p.until && ` · loopt tot ${day(p.until)}`}
                {p.edition && ` · ${edition(p.edition)}`}
              </p>
              {p.status === "active" && (p.source === "gift" || p.source === "manual") && (
                <button className="link small" onClick={() => void act({ do: "take-back", purchase: p.id })}>Intrekken</button>
              )}
            </Row>
          ))}
        </List>
      )}

      {tab === "visitors" && (
        <>
          <nav className="topic-chips" aria-label="Periode">
            {PERIODS.map((p) => (
              <button key={p.days} aria-pressed={days === p.days} className={days === p.days ? "chosen-level" : ""}
                      onClick={() => { setDays(p.days); void load(p.days); }}>
                {p.label}
              </button>
            ))}
          </nav>
          <p className="small muted">Tot 13 december 2026 tellen ook automatische bezoeken mee. Daarna alleen echte mensen.</p>
          <div className="owner-table">
            <table className="partner-months">
              <thead>
                <tr><th>Waarvandaan</th><th>Kwam</th><th>Begon</th><th>Examen</th><th>Zag prijs</th><th>Naar betalen</th><th>Betaalde</th></tr>
              </thead>
              <tbody>
                {visitors.map((v) => (
                  <tr key={`${v.edition}/${v.campaign}`}>
                    <td>{v.campaign || "zonder link"}<br /><span className="small muted">{edition(v.edition)}</span></td>
                    <td>{v.came}</td><td>{v.started}</td><td>{v.exam}</td><td>{v.offer}</td><td>{v.toPay}</td><td>{v.paid}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "feedback" && (
        <>
          {feedback.length > 0 && (
            <p className="small muted">
              {FACES.map((face, i) => `${face} ${feedback.filter((f) => f.rating === 3 - i).length}`).join(" · ")}
            </p>
          )}
          <List empty="Nog geen feedback uit het spel.">
            {feedback.map((f) => (
              <Row key={f.id} title={`${FACES[3 - f.rating] ?? "?"} ${f.text ?? ""}`.trim()}>
                <p className="small muted">
                  {moment(f.at)} · {f.game} deel {f.part} · {language.of(f.lang)}{f.level && ` · ${f.level}`}
                </p>
              </Row>
            ))}
          </List>
        </>
      )}
    </>
  );
}

/** The game's three faces, best first: rating 3, 2, 1. */
const FACES = ["😍", "🙂", "😕"];

const PLUS = Object.values(PRODUCTS).filter((p) => p.kind === "membership");
const LENGTHS: Record<GiftLength, string> = { month: "1 maand", year: "1 jaar", forever: "Voor altijd" };

function GivePlus({ onGive }: { onGive: (product: string, length: GiftLength) => Promise<void> }) {
  const [slug, setSlug] = useState(PLUS[0]?.slug ?? "");
  const [length, setLength] = useState<GiftLength>("month");
  const [busy, setBusy] = useState(false);
  return (
    <Fold title="Plus geven">
      <div className="partner-fields">
        <select aria-label="Taal" value={slug} onChange={(e) => setSlug(e.target.value)}>
          {PLUS.map((p) => <option key={p.slug} value={p.slug}>{language.of(p.slug.replace("plus-", ""))}</option>)}
        </select>
        <select aria-label="Hoe lang" value={length} onChange={(e) => setLength(e.target.value as GiftLength)}>
          {Object.entries(LENGTHS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <button className="primary" disabled={busy} onClick={() => {
          setBusy(true);
          void onGive(slug, length).finally(() => setBusy(false));
        }}>
          Plus geven
        </button>
      </div>
    </Fold>
  );
}

function List({ empty, children }: { empty: string; children: React.ReactNode[] }) {
  return children.length ? <div className="owner-list">{children}</div> : <p className="card muted">{empty}</p>;
}

function Row({ title, mark, children }: { title: string; mark?: string; children: React.ReactNode }) {
  return (
    <section className="card owner-row">
      <div className="partner-top"><strong>{title}</strong>{mark && <span className="owner-mark">{mark}</span>}</div>
      {children}
    </section>
  );
}
