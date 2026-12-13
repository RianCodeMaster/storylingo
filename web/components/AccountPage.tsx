"use client";

import { useEffect, useState } from "react";
import ExamRow from "./ExamRow";
import TopBar from "@/components/TopBar";
import {
  type Account,
  type CodeFor,
  currentAccount,
  loginHref,
  logOut,
  marketingConsent,
  sendCode,
  setMarketing,
  verifyCode,
} from "@/lib/account";
import { openPortal, paidWithStripe } from "@/lib/checkout";
import { isEdition } from "@/lib/editions";
import { lastEdition } from "@/lib/enrollment";
import { useI18n } from "@/lib/i18n";
import { myPartner } from "@/lib/partners";
import { ownedProducts, PRODUCTS } from "@/lib/products";
import { ensureLearner } from "@/lib/supabase";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * The account page (docs/accounts.md). Without an address: why to save the progress, one e-mail field (new address:
 * this account is saved; known address: log in to it) and then the 6-digit code. With an address: who you are, your
 * packs, the yes/no to tips, and logging out.
 */
export function AccountPage() {
  const { lang, dict, fill, edition, home } = useI18n();
  // Came here on the way to paying (?next=/almanya/p/dtz-training): say so, instead of "save your progress".
  const [buying, setBuying] = useState<string | null>(null);
  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("next") ?? "";
    const slug = next.startsWith(`${home}/p/`) ? next.slice(`${home}/p/`.length) : "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value (the address), unknown during server render
    setBuying(PRODUCTS[slug]?.texts[edition.base]?.title ?? null);
  }, [home, edition.base]);
  const [account, setAccount] = useState<Account | null>(null);
  const [owned, setOwned] = useState<Set<string>>(new Set());
  const [marketing, setMarketingState] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeFor, setCodeFor] = useState<CodeFor | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);
  const [partner, setPartner] = useState(false);

  useEffect(() => {
    (async () => {
      await ensureLearner(lang);
      const me = await currentAccount();
      setAccount(me);
      setOwned(await ownedProducts());
      if (me && !me.anonymous) {
        setMarketingState(await marketingConsent(me.id));
        setPaid(await paidWithStripe());
        setPartner(!!(await myPartner()));
      }
    })().catch((e) => setProblem(String(e.message ?? e)));
  }, [lang]);

  const explain = (e: { code?: string; message?: string; status?: number }) =>
    e.status === 429 || /rate limit/i.test(e.message ?? "") ? dict.account.tooMany : String(e.message ?? e);

  async function askCode(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) return setProblem(dict.waitlist.invalid);
    setBusy(true);
    setProblem(null);
    try {
      setCodeFor(await sendCode(email));
    } catch (err) {
      setProblem(explain(err as { message?: string }));
    } finally {
      setBusy(false);
    }
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (!codeFor) return;
    setBusy(true);
    setProblem(null);
    try {
      await verifyCode(email, code, codeFor, marketing);
      // Start clean as the saved (or logged-in) account: a full load, so every page and the learner cache in
      // lib/supabase.ts start from this account (a client-side push would keep the old learner).
      // Came here to pay (?next=/almanya/p/plus-de): straight back there. Only addresses inside this edition.
      const next = new URLSearchParams(window.location.search).get("next");
      // Otherwise, an account already learning in another edition (another device, another browser language):
      // on to that edition, which the browser then remembers (proxy.ts), so they keep their own language.
      const mine = next ? null : await lastEdition().catch(() => null);
      window.location.href =
        next?.startsWith(`${home}/`) && !next.startsWith("//")
          ? next
          : mine && isEdition(mine) && `/${mine}` !== home
            ? `/${mine}`
            : `${home}/account`;
    } catch (err) {
      const status = (err as { status?: number }).status;
      setProblem(status === 429 ? dict.account.tooMany : dict.account.wrongCode);
      setBusy(false);
    }
  }

  async function leave() {
    await logOut();
    window.location.href = loginHref(lang);
  }

  if (!account) {
    return (
      <main>
        <TopBar title={dict.account.title} />
        <p className="muted">{problem ?? dict.common.loading}</p>
      </main>
    );
  }

  const mine = Object.values(PRODUCTS).filter((p) => owned.has(p.slug) && p.texts[edition.base]);

  if (!account.anonymous) {
    return (
      <main>
        <TopBar title={dict.account.title} />
        <section className="card account">
          <p>✅ {fill(dict.account.loggedInAs, { email: account.email ?? "" })}</p>
        </section>
        <h2 className="section-title">{dict.account.products}</h2>
        {mine.length ? (
          <nav className="exam-rows">
            {mine.map((p) => (
              <ExamRow key={p.slug} icon={p.texts[edition.base].icon} title={p.texts[edition.base].title} sub={dict.product.owned} href={`${home}/p/${p.slug}`} />
            ))}
          </nav>
        ) : (
          <p className="muted">{dict.account.noProducts}</p>
        )}
        {paid && (
          // Cancelling, another card, invoices: all in Stripe's own portal.
          <button className="secondary" onClick={() => void openPortal(edition.slug).then((e) => e && setProblem(dict.pay.failed))}>
            {dict.pay.manage}
          </button>
        )}
        {partner && (
          // Outside the edition: its own pages, so a full link instead of one inside the app.
          <nav className="exam-rows">
            <ExamRow icon="🤝" title={dict.partners.dash.title} href={`/partners/dashboard?lang=${lang}`} />
          </nav>
        )}
        {problem && <p className="small">{problem}</p>}
        <label className="check">
          <input
            type="checkbox"
            checked={marketing}
            onChange={(e) => {
              setMarketingState(e.target.checked);
              void setMarketing(account.id, e.target.checked);
            }}
          />
          {dict.account.marketing}
        </label>
        <button className="link muted" onClick={() => void leave()}>
          {dict.account.logout}
        </button>
        <p className="muted small">{dict.account.logoutNote}</p>
      </main>
    );
  }

  return (
    <main>
      <TopBar title={buying ?? dict.account.saveTitle} />
      <section className="card account">
        {!codeFor ? (
          <form onSubmit={askCode}>
            <p>{buying ? fill(dict.product.onTheWay, { product: buying }) : dict.account.saveWhy}</p>
            <input
              type="email"
              dir="ltr"
              inputMode="email"
              autoComplete="email"
              placeholder={dict.account.email}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label className="check">
              <input type="checkbox" checked={marketing} onChange={(e) => setMarketingState(e.target.checked)} />
              {dict.account.marketing}
            </label>
            <button className="primary" disabled={busy}>
              {dict.account.send}
            </button>
            <p className="muted small">{dict.account.haveAccount}</p>
          </form>
        ) : (
          <form onSubmit={confirm}>
            <p>{fill(codeFor === "save" ? dict.account.sentSave : dict.account.sentLogin, { email: email.trim() })}</p>
            {codeFor === "login" && <p className="muted small">{dict.account.loginNote}</p>}
            <input
              className="code"
              dir="ltr"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder={dict.account.code}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
            <button className="primary" disabled={busy || code.length !== 6}>
              {dict.account.confirm}
            </button>
            <button
              type="button"
              className="link muted"
              onClick={() => {
                setCodeFor(null);
                setCode("");
                setProblem(null);
              }}
            >
              {dict.account.other}
            </button>
          </form>
        )}
        {problem && <p className="small">{problem}</p>}
      </section>
    </main>
  );
}
