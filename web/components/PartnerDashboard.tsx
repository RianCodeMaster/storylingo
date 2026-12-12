"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useState } from "react";
import { currentAccount, logOut } from "@/lib/account";
import {
  addStudents,
  emailsIn,
  myMonths,
  myPartner,
  myStudents,
  type Partner,
  partnerLink,
  type PartnerMonth,
  type PartnerStudent,
  removeStudent,
  updatePartner,
} from "@/lib/partners";
import type { PartnerTexts } from "@/app/(hub)/partners/texts";
import { PartnerJoin } from "./PartnerJoin";
import { PartnerVideos } from "./PartnerVideos";

/**
 * A partner's overview (app/(hub)/partners/dashboard): their link with a QR code and a WhatsApp share, their students
 * (added by e-mail, or a count of those who came through the link), what they earned per month and where to pay it.
 * Not signed in: the e-mail login first. Signed in but not a partner: a link to sign up.
 */
export function PartnerDashboard(props: { t: PartnerTexts; base: string; editions: { slug: string; label: string }[] }) {
  const t = props.t.dash;
  const q = `?lang=${props.base}`;
  const [state, setState] = useState<"loading" | "login" | "none" | "ready">("loading");
  const [partner, setPartner] = useState<Partner | null>(null);
  const [students, setStudents] = useState<PartnerStudent[]>([]);
  const [months, setMonths] = useState<PartnerMonth[]>([]);

  // Who is signed in and, for a partner, everything the overview shows; read first, then shown in one go.
  const load = useCallback(async () => {
    const next = await readOverview();
    setPartner(next.partner);
    setStudents(next.students);
    setMonths(next.months);
    setState(next.state);
  }, []);
  useEffect(() => {
    let live = true;
    void readOverview().then((next) => {
      if (!live) return;
      setPartner(next.partner);
      setStudents(next.students);
      setMonths(next.months);
      setState(next.state);
    });
    return () => {
      live = false;
    };
  }, []);

  if (state === "loading") return <p className="muted center">…</p>;
  if (state === "login")
    return <PartnerJoin t={props.t} base={props.base} editions={props.editions} mode="login" onLoggedIn={() => void load()} />;
  if (state === "none")
    return (
      <div className="card partner-form">
        <p>{t.notPartner}</p>
        <a className="cta" href={`/partners/join${q}`}>
          {t.toJoin}
        </a>
      </div>
    );
  return <Overview {...props} partner={partner!} students={students} months={months} reload={load} setPartner={setPartner} />;
}

async function readOverview(): Promise<{
  state: "login" | "none" | "ready";
  partner: Partner | null;
  students: PartnerStudent[];
  months: PartnerMonth[];
}> {
  const empty = { partner: null, students: [], months: [] };
  const account = await currentAccount().catch(() => null);
  if (!account || account.anonymous) return { state: "login", ...empty };
  const partner = await myPartner();
  if (!partner) return { state: "none", ...empty };
  const [students, months] = await Promise.all([myStudents(), myMonths()]);
  return { state: "ready", partner, students, months };
}

const date = (iso: string | null, lang: string) =>
  iso ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)) : "";
const money = (cents: number, currency: string, lang: string) =>
  new Intl.NumberFormat(lang, { style: "currency", currency: (currency || "eur").toUpperCase() }).format(cents / 100);

function Overview(props: {
  t: PartnerTexts;
  base: string;
  partner: Partner;
  students: PartnerStudent[];
  months: PartnerMonth[];
  reload: () => Promise<void>;
  setPartner: (p: Partner) => void;
}) {
  const { t: all, base, partner, students, months } = props;
  const t = all.dash;
  const link = partnerLink(partner.code);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [emails, setEmails] = useState("");
  const [added, setAdded] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void QRCode.toDataURL(link, { width: 480, margin: 2 }).then(setQr);
  }, [link]);

  const joined = students.filter((s) => s.joined_at);
  const waiting = students.filter((s) => !s.joined_at);
  const byLink = joined.filter((s) => !s.email).length;
  const thisMonth = new Date().toISOString().slice(0, 7);
  const currency = months[0]?.currency ?? "eur";
  const earnedNow = months.filter((m) => m.month.startsWith(thisMonth)).reduce((n, m) => n + m.earned, 0);
  const earnedAll = months.reduce((n, m) => n + m.earned, 0);
  const share = t.shareText.replace("{link}", link);

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = emailsIn(emails);
    if (!list.length) return;
    setBusy(true);
    try {
      setAdded(await addStudents(list));
      setEmails("");
      await props.reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="muted">{t.hello.replace("{name}", partner.name)}</p>

      <section className="card partner-link">
        <h2>{t.linkTitle}</h2>
        <p className="partner-link-url" dir="ltr">
          {link.replace(/^https?:\/\//, "")}
        </p>
        <div className="partner-actions">
          <button type="button" className="cta" onClick={() => void copy()}>
            {copied ? `✓ ${t.copied}` : t.copy}
          </button>
          <a className="cta cta-secondary" href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noreferrer">
            {t.whatsapp}
          </a>
        </div>
        {qr && (
          <div className="partner-qr">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={t.qr} width={200} height={200} />
            <a href={qr} download={`qissio-${partner.code}.png`} className="small">
              {t.download}
            </a>
          </div>
        )}
        {!partner.payouts_approved_at && <p className="small muted">{t.pendingApproval}</p>}
      </section>

      <PartnerVideos t={all.videos} partner={partner} />

      <section className="partner-stats">
        <Stat label={t.stats.students} value={String(joined.length)} />
        <Stat label={t.stats.waiting} value={String(waiting.length)} />
        <Stat label={t.stats.month} value={money(earnedNow, currency, base)} />
        <Stat label={t.stats.total} value={money(earnedAll, currency, base)} />
      </section>

      <section className="card partner-students">
        <h2>{t.studentsTitle}</h2>
        <form onSubmit={add} className="partner-fields">
          <label>
            <span className="small muted">{t.add}</span>
            <textarea rows={3} value={emails} onChange={(e) => setEmails(e.target.value)} dir="ltr"
                      placeholder="name@example.com" />
          </label>
          <p className="small muted">{t.addHelp}</p>
          <button className="cta" disabled={busy || !emailsIn(emails).length}>
            {t.addButton}
          </button>
          {added !== null && <p className="small ok">✓ {t.added.replace("{n}", String(added))}</p>}
        </form>
        {byLink > 0 && <p>🔗 {t.viaLink.replace("{n}", String(byLink))}</p>}
        {students.some((s) => s.email) ? (
          <ul className="partner-list">
            {students
              .filter((s) => s.email)
              .map((s) => (
                <li key={s.email}>
                  <span dir="ltr">{s.email}</span>
                  <span className="small muted">
                    {s.joined_at ? t.joined.replace("{date}", date(s.joined_at, base)) : t.waitingOne}
                    {s.last_active && ` · ${t.active.replace("{date}", date(s.last_active, base))}`}
                  </span>
                  {!s.joined_at && (
                    <button type="button" className="link small"
                            onClick={() => void removeStudent(s.email!).then(props.reload)}>
                      {t.remove}
                    </button>
                  )}
                </li>
              ))}
          </ul>
        ) : (
          byLink === 0 && <p className="muted">{t.noStudents}</p>
        )}
      </section>

      <section className="card">
        <h2>{t.monthsTitle}</h2>
        {months.length ? (
          <table className="partner-months">
            <thead>
              <tr>
                <th>{t.monthCols.month}</th>
                <th>{t.monthCols.payments}</th>
                <th>{t.monthCols.earned}</th>
                <th>{t.monthCols.payable}</th>
                <th>{t.monthCols.paid}</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month + m.currency}>
                  <td>{new Intl.DateTimeFormat(base, { month: "long", year: "numeric" }).format(new Date(m.month))}</td>
                  <td>{m.payments}</td>
                  <td>{money(m.earned, m.currency, base)}</td>
                  <td>{money(m.payable, m.currency, base)}</td>
                  <td>{money(m.paid_out, m.currency, base)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">{t.noMonths}</p>
        )}
      </section>

      <Payout t={t} partner={partner} onSaved={props.setPartner} />

      <p className="center small">
        <a href={`/partners/terms?lang=${base}`}>{all.termsLink}</a> ·{" "}
        <button type="button" className="link small" onClick={() => void logOut().then(() => window.location.reload())}>
          {t.logout}
        </button>
      </p>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card partner-stat">
      <strong>{value}</strong>
      <span className="small muted">{label}</span>
    </div>
  );
}

function Payout(props: { t: PartnerTexts["dash"]; partner: Partner; onSaved: (p: Partner) => void }) {
  const { t, partner } = props;
  const [method, setMethod] = useState(partner.payout_method ?? "iban");
  const [details, setDetails] = useState(partner.payout_details ?? "");
  const [holder, setHolder] = useState(partner.payout_name ?? "");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      props.onSaved(await updatePartner(partner.name, method, details, holder));
      setSaved(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <h2>{t.payoutTitle}</h2>
      <p className="small muted">{t.payoutHelp}</p>
      <form onSubmit={save} className="partner-fields">
        <label>
          <span className="small muted">{t.method}</span>
          <select value={method} onChange={(e) => setMethod(e.target.value as "iban" | "paypal")}>
            <option value="iban">{t.iban}</option>
            <option value="paypal">{t.paypal}</option>
          </select>
        </label>
        <label>
          <span className="small muted">{t.holder}</span>
          <input value={holder} maxLength={120} onChange={(e) => setHolder(e.target.value)} />
        </label>
        <label>
          <span className="small muted">{t.details}</span>
          <input value={details} maxLength={200} dir="ltr" onChange={(e) => {
            setDetails(e.target.value);
            setSaved(false);
          }} />
        </label>
        <button className="cta" disabled={busy}>
          {saved ? `✓ ${t.saved}` : t.save}
        </button>
      </form>
    </section>
  );
}
