import type { Metadata } from "next";
import { Brand } from "@/components/Brand";
import { LangLinks, PageLanguage } from "@/components/PartnerCalc";
import { PartnerJoin } from "@/components/PartnerJoin";
import { partnerEditions, partnerPage } from "../texts";

/** Becoming a partner: e-mail, code, then name, link and edition (components/PartnerJoin.tsx). */

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const instant = false;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { t } = await partnerPage(searchParams);
  return { title: `${t.join.title} – Qissio`, robots: { index: false } };
}

export default async function JoinPage({ searchParams }: Props) {
  const page = await partnerPage(searchParams);
  return (
    <main className="landing partners" lang={page.base} dir={page.dir}>
      <PageLanguage lang={page.base} dir={page.dir} script={page.script} />
      <header className="partner-top">
        <Brand />
        <LangLinks langs={page.langs} current={page.base} path="/partners/join" />
      </header>
      <h1>{page.t.join.title}</h1>
      <PartnerJoin t={page.t} login={page.login} base={page.base} editions={partnerEditions(page.base)} />
    </main>
  );
}
