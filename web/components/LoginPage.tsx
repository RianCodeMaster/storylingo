"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ExamRow from "@/components/ExamRow";
import { LoginForm, type LoginTexts } from "@/components/LoginForm";
import { currentAccount, logOut } from "@/lib/account";
import { isEdition } from "@/lib/editions";
import { lastEdition } from "@/lib/enrollment";
import { myPartner } from "@/lib/partners";

interface Place {
  icon: string;
  title: string;
  href: string;
}

/**
 * /login, for everyone. Nobody has to know which page is theirs: after the code (or at once, when this browser is
 * still signed in) a learner goes to the language they learned last and a partner to their overview. Only someone with
 * more than one place, such as a teacher who also learns, chooses.
 */
export function LoginPage({ t, partnerTitle, base }: { t: LoginTexts; partnerTitle: string; base: string }) {
  const [places, setPlaces] = useState<Place[] | null>(null); // [] : not signed in
  const [email, setEmail] = useState("");

  const go = useCallback(async () => {
    const account = await currentAccount().catch(() => null);
    if (!account || account.anonymous) return setPlaces([]);
    const [edition, partner] = await Promise.all([lastEdition().catch(() => null), myPartner().catch(() => null)]);
    const found: Place[] = [];
    if (edition && isEdition(edition)) found.push({ icon: "📖", title: t.learn, href: `/${edition}` });
    if (partner) found.push({ icon: "🤝", title: partnerTitle, href: `/partners/dashboard?lang=${base}` });
    if (account.owner) found.push({ icon: "🔑", title: "Beheer", href: "/beheer" });
    if (found.length > 1) {
      setEmail(account.email ?? "");
      return setPlaces(found);
    }
    // A full load, so every page starts as this account. Nothing yet (a new account): qissio.com, to choose a language.
    window.location.replace(new URL(found[0]?.href ?? "/", window.location.origin));
  }, [t, partnerTitle, base]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- who is signed in is only known in the browser
    void go();
  }, [go]);

  if (!places) return <p className="muted center">…</p>;
  if (!places.length)
    return (
      <>
        <h1>{t.login}</h1>
        <LoginForm t={t} base={base} onDone={go} />
        <p className="center"><Link href="/" className="muted">{t.without}</Link></p>
      </>
    );
  return (
    <>
      <h1>{t.where}</h1>
      <nav className="exam-rows">
        {places.map((p) => <ExamRow key={p.href} icon={p.icon} title={p.title} href={p.href} />)}
      </nav>
      <p className="center small muted">
        {t.loggedInAs.replace("{email}", email)} ·{" "}
        <button type="button" className="link small" onClick={() => void logOut().then(() => setPlaces([]))}>{t.logout}</button>
      </p>
    </>
  );
}
