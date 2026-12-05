"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type CodeFor, currentAccount, sendCode, verifyCode } from "@/lib/account";
import { becomePartner, codeFree, myPartner, toCode } from "@/lib/partners";
import { ensureLearner } from "@/lib/supabase";
import type { PartnerTexts } from "@/app/(hub)/partners/texts";

/**
 * Becoming a partner (app/(hub)/partners/join), in as few steps as possible:
 * 1. e-mail address and the 6-digit code (the same login as learners, lib/account.ts; no password);
 * 2. name, link and edition, then the link exists at once.
 * Someone who already is a partner goes straight to their overview. With mode "login" (the overview without an
 * account) only step 1 is shown.
 */
export function PartnerJoin(props: {
  t: PartnerTexts;
  base: string;
  editions: { slug: string; label: string }[];
  mode: "join" | "login";
  onLoggedIn?: () => void;
}) {
  const t = props.t.join;
  const router = useRouter();
  const q = `?lang=${props.base}`;
  const [step, setStep] = useState<"loading" | "email" | "code" | "details">("loading");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeFor, setCodeFor] = useState<CodeFor>("save");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [checked, setChecked] = useState<{ code: string; free: boolean } | null>(null);
  const [edition, setEdition] = useState(props.editions[0]?.slug ?? "");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Signed in with an address already? Then skip the code: a partner goes to the overview, anyone else to step 2.
  useEffect(() => {
    void (async () => {
      const account = await currentAccount().catch(() => null);
      if (account && !account.anonymous && account.email) return afterLogin();
      setStep("email");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function afterLogin() {
    if (props.mode === "login") return props.onLoggedIn?.();
    if (await myPartner()) return router.replace(`/partners/dashboard${q}`);
    setStep("details");
  }

  // The link follows the name until the partner edits it; while typing, say whether it is free.
  const link = slugTouched ? toCode(slug) : toCode(name);
  const free = link && checked?.code === link ? checked.free : null;
  useEffect(() => {
    if (!link) return;
    let live = true;
    const timer = setTimeout(() => void codeFree(link).then((f) => live && setChecked({ code: link, free: f })), 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [link]);

  const run = (work: () => Promise<void>) => async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      console.warn(err);
      setError(t.error);
    } finally {
      setBusy(false);
    }
  };

  const submitEmail = run(async () => {
    await ensureLearner(props.base); // an (anonymous) account to put the address on
    setCodeFor(await sendCode(email));
    setStep("code");
  });
  const submitCode = run(async () => {
    await verifyCode(email, code, codeFor, false);
    await afterLogin();
  });
  const submitDetails = run(async () => {
    await becomePartner(name.trim(), link, edition);
    router.replace(`/partners/dashboard${q}`);
  });

  if (step === "loading") return <p className="muted center">…</p>;

  return (
    <div className="card partner-form">
      {step !== "details" && (
        <>
          <p className="muted">{t.intro}</p>
          <form onSubmit={submitEmail} className="partner-fields">
            <label>
              <span className="small muted">{t.email}</span>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email"
                     disabled={step === "code"} dir="ltr" />
            </label>
            {step === "email" && (
              <button className="cta" disabled={busy || !email}>
                {t.sendCode}
              </button>
            )}
          </form>
        </>
      )}
      {step === "code" && (
        <form onSubmit={submitCode} className="partner-fields">
          <p className="small">{t.codeSent.replace("{email}", email)}</p>
          <label>
            <span className="small muted">{t.code}</span>
            <input inputMode="numeric" autoComplete="one-time-code" required value={code} maxLength={6} dir="ltr"
                   onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          </label>
          <button className="cta" disabled={busy || code.length !== 6}>
            {t.verify}
          </button>
        </form>
      )}
      {step === "details" && (
        <form onSubmit={submitDetails} className="partner-fields">
          <h2>{t.detailsTitle}</h2>
          <label>
            <span className="small muted">{t.name}</span>
            <input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            <span className="small muted">{t.slug}</span>
            <span className="partner-slug" dir="ltr">
              <span className="muted">qissio.com/v/</span>
              <input required value={slugTouched ? slug : link} dir="ltr"
                     onChange={(e) => {
                       setSlugTouched(true);
                       setSlug(e.target.value);
                     }} />
            </span>
            {free !== null && <span className={`small ${free ? "ok" : "bad"}`}>{free ? `✓ ${t.slugFree}` : t.slugTaken}</span>}
          </label>
          <label>
            <span className="small muted">{t.edition}</span>
            <select value={edition} onChange={(e) => setEdition(e.target.value)}>
              {props.editions.map((e) => (
                <option key={e.slug} value={e.slug}>
                  {e.label}
                </option>
              ))}
            </select>
          </label>
          <label className="partner-agree">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>
              {t.agree.split("{terms}")[0]}
              <a href={`/partners/terms${q}`} target="_blank">
                {props.t.termsLink}
              </a>
              {t.agree.split("{terms}")[1]}
            </span>
          </label>
          <button className="cta" disabled={busy || !agree || !link || free === false || name.trim().length < 2}>
            {t.submit}
          </button>
        </form>
      )}
      {error && <p className="small bad">{error}</p>}
    </div>
  );
}
