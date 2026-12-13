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
 * /login, for everyone. Nobody has to know which page is theirs: after the code a learner goes to the language they
 * learned last and a partner to their overview; someone with more than one place, such as a teacher who also learns,
 * chooses. A browser that is still signed in shows whose account it is and waits: silently going on as someone else
 * (a private window keeps its login while another one is open) is confusing, and may be the wrong person.
 */
export function LoginPage({ t, partnerTitle, base }: { t: LoginTexts; partnerTitle: string; base: string }) {
  const [places, setPlaces] = useState<Place[] | null>(null); // [] : not signed in
  const [email, setEmail] = useState("");

  const show = useCallback(async (justLoggedIn: boolean) => {
    const account = await currentAccount().catch(() => null);
    if (!account || account.anonymous) return setPlaces([]);
    const [edition, partner] = await Promise.all([lastEdition().catch(() => null), myPartner().catch(() => null)]);
    const found: Place[] = [];
    if (edition && isEdition(edition)) found.push({ icon: "📖", title: t.learn, href: `/${edition}` });
    if (partner) found.push({ icon: "🤝", title: partnerTitle, href: `/partners/dashboard?lang=${base}` });
    if (account.owner) found.push({ icon: "🔑", title: "Beheer", href: "/beheer" });
    // Nothing yet (a new account): the front page, to choose a language.
    if (!found.length) found.push({ icon: "📖", title: t.learn, href: "/?choose=1" });
    // A full load, so every page starts as this account.
    if (justLoggedIn && found.length === 1) return window.location.replace(new URL(found[0].href, window.location.origin));
    setEmail(account.email ?? "");
    setPlaces(found);
  }, [t, partnerTitle, base]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- who is signed in is only known in the browser
    void show(false);
  }, [show]);

  if (!places) return <p className="muted center">…</p>;
  if (!places.length)
    return (
      <>
        <h1>{t.login}</h1>
        <LoginForm t={t} base={base} onDone={() => show(true)} />
        <p className="center"><Link href="/" className="muted">{t.without}</Link></p>
      </>
    );
  return (
    <>
      <h1>{t.where}</h1>
      <p className="card login-who">✅ {t.loggedInAs.replace("{email}", email)}</p>
      <nav className="exam-rows">
        {places.map((p) => <ExamRow key={p.href} icon={p.icon} title={p.title} href={p.href} />)}
      </nav>
      <button type="button" className="cta cta-secondary" onClick={() => void logOut().then(() => setPlaces([]))}>{t.switch}</button>
    </>
  );
}
