"use client";

import { useState } from "react";
import type en from "@/dictionaries/en.json";
import { type CodeFor, sendCode, verifyCode } from "@/lib/account";
import { lastEdition } from "@/lib/enrollment";
import { ensureLearner } from "@/lib/supabase";

export type LoginTexts = (typeof en)["account"];

/**
 * Logging in: an e-mail address, then the 6-digit code (lib/account.ts). The same form everywhere outside an edition:
 * the login page, the partner pages and the owner's page. Only show it to someone who is not signed in: with an
 * account already open, a new address would replace that account's own. An address without an account gets one, and
 * says so first, so a typing mistake does not look like lost progress.
 */
export function LoginForm({ t, base, onDone }: { t: LoginTexts; base: string; onDone: () => void | Promise<void> }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeFor, setCodeFor] = useState<CodeFor | null>(null);
  const [leaves, setLeaves] = useState(false); // logging in leaves what this browser did without an account behind
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const fill = (text: string) => text.replace("{email}", email.trim());

  const run = (work: () => Promise<void>, otherwise: string) => async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await work();
    } catch (err) {
      const { status, message = "" } = err as { status?: number; message?: string };
      setProblem(status === 429 || /rate limit/i.test(message) ? t.tooMany : otherwise);
    } finally {
      setBusy(false);
    }
  };

  const askCode = run(async () => {
    await ensureLearner(base); // an (anonymous) account to put a new address on
    setLeaves(!!(await lastEdition()));
    setCodeFor(await sendCode(email));
  }, t.failed);
  const confirm = run(async () => {
    await verifyCode(email, code, codeFor!, false);
    await onDone();
  }, t.wrongCode);

  return (
    <div className="card partner-form">
      {!codeFor ? (
        <form onSubmit={askCode} className="partner-fields">
          <p className="muted">{t.loginIntro}</p>
          <input type="email" required dir="ltr" inputMode="email" autoComplete="email" placeholder={t.email}
                 aria-label={t.email} value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="cta" disabled={busy || !email.trim()}>{t.send}</button>
        </form>
      ) : (
        <form onSubmit={confirm} className="partner-fields">
          <p>{fill(codeFor === "save" ? t.newAddress : t.sentSave)}</p>
          <input className="code" required dir="ltr" inputMode="numeric" autoComplete="one-time-code" autoFocus
                 placeholder={t.code} aria-label={t.code} value={code}
                 onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          <button className="cta" disabled={busy || code.length !== 6}>{t.login}</button>
          <p className="muted small">{t.spam}{codeFor === "login" && leaves && ` ${t.loginNote}`}</p>
          <button type="button" className="link muted" onClick={() => {
            setCodeFor(null);
            setCode("");
            setProblem(null);
          }}>
            {t.other}
          </button>
        </form>
      )}
      {problem && <p className="small bad" role="alert">{problem}</p>}
    </div>
  );
}
