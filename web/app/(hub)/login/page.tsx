import type { Metadata } from "next";
import Link from "next/link";
import { LoginPage } from "@/components/LoginPage";
import { LangLinks, PageLanguage } from "@/components/PartnerCalc";
import { partnerPage } from "../partners/texts";

/** qissio.com/login: the one login for learners, partners and the owner (components/LoginPage.tsx). */

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const instant = false;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { login } = await partnerPage(searchParams);
  return { title: `${login.login} – Qissio`, robots: { index: false } };
}

export default async function Page({ searchParams }: Props) {
  const page = await partnerPage(searchParams);
  return (
    <main className="landing partners" lang={page.base} dir={page.dir}>
      <PageLanguage lang={page.base} dir={page.dir} script={page.script} />
      <header className="partner-top">
        <Link href="/" className="edition-name brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="brand-icon" />
          Qissio
        </Link>
        <LangLinks langs={page.langs} current={page.base} path="/login" />
      </header>
      <LoginPage t={page.login} partnerTitle={page.t.dash.title} base={page.base} />
    </main>
  );
}
