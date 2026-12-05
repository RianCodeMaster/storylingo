import type { Metadata } from "next";
import { LangLinks, PageLanguage } from "@/components/PartnerCalc";
import { PartnerDashboard } from "@/components/PartnerDashboard";
import { partnerEditions, partnerPage } from "../texts";

/** A partner's own overview: link, QR code, students, earnings, payout (components/PartnerDashboard.tsx). */

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const instant = false;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { t } = await partnerPage(searchParams);
  return { title: `${t.dash.title} – Qissio`, robots: { index: false } };
}

export default async function DashboardPage({ searchParams }: Props) {
  const page = await partnerPage(searchParams);
  return (
    <main className="landing partners" lang={page.base} dir={page.dir}>
      <PageLanguage lang={page.base} dir={page.dir} script={page.script} />
      <header className="partner-top">
        <a href={`/partners?lang=${page.base}`} className="edition-name brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="brand-icon" />
          Qissio
        </a>
        <LangLinks langs={page.langs} current={page.base} path="/partners/dashboard" />
      </header>
      <h1>{page.t.dash.title}</h1>
      <PartnerDashboard t={page.t} base={page.base} editions={partnerEditions(page.base)} />
    </main>
  );
}
