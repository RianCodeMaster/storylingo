import type { Metadata } from "next";
import { Legal, legalTitle } from "@/components/Legal";
import { LangLinks, PageLanguage } from "@/components/PartnerCalc";
import { partnerPage } from "../texts";

/** The partner terms (web/legal/texts.ts, `partners`), in the language of the partner pages. */

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const instant = false;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { base } = await partnerPage(searchParams);
  return { title: `${legalTitle(base, "partners")} – Qissio`, alternates: { canonical: "/partners/terms" } };
}

export default async function PartnerTermsPage({ searchParams }: Props) {
  const page = await partnerPage(searchParams);
  return (
    <div className="partners" lang={page.base} dir={page.dir}>
      <PageLanguage lang={page.base} dir={page.dir} script={page.script} />
      <header className="partner-top legal-top">
        <a href={`/partners?lang=${page.base}`} className="edition-name brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="brand-icon" />
          Qissio
        </a>
        <LangLinks langs={page.langs} current={page.base} path="/partners/terms" />
      </header>
      <Legal base={page.base} which="partners" />
    </div>
  );
}
