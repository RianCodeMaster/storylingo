import type { Metadata } from "next";
import Link from "next/link";
import { LangLinks, PageLanguage, PartnerCalc } from "@/components/PartnerCalc";
import { loginHref } from "@/lib/account";
import { siteUrl } from "@/lib/site";
import { partnerExample, partnerPage } from "./texts";

/**
 * qissio.com/partners: why a teacher, school or course would recommend Qissio, how it works, what they earn (30% of
 * every payment, every month the student stays) and the questions they will have. Server-rendered for search
 * engines; only the earnings example is interactive. Sign-up: /partners/join; their overview: /partners/dashboard.
 */

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const instant = false;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { t } = await partnerPage(searchParams);
  return {
    metadataBase: new URL(siteUrl()),
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: { canonical: "/partners", languages: { nl: "/partners?lang=nl", en: "/partners?lang=en", ar: "/partners?lang=ar" } },
    openGraph: { title: t.metaTitle, description: t.metaDescription, type: "website", siteName: "Qissio", url: "/partners" },
  };
}

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");

export default async function PartnersPage({ searchParams }: Props) {
  const page = await partnerPage(searchParams);
  const { t, base } = page;
  const example = partnerExample(base);
  const q = `?lang=${base}`;
  const arrow = page.dir === "rtl" ? "←" : "→";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <main className="landing partners" lang={base} dir={page.dir}>
      <PageLanguage lang={base} dir={page.dir} script={page.script} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="partner-top">
        <Link href="/" className="edition-name brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="brand-icon" />
          Qissio
        </Link>
        <a className="login-button" href={loginHref(base)}>{page.login.login}</a>
        <LangLinks langs={page.langs} current={base} path="/partners" />
      </header>

      <section className="landing-hero card">
        <p className="partner-badge small">{t.badge}</p>
        <h1>{t.h1}</h1>
        <p className="muted">{t.sub}</p>
        <a className="cta cta-big" href={`/partners/join${q}`}>
          {t.cta} {arrow}
        </a>
        <p className="center small">
          <a href={loginHref(base)}>{t.loginLink}</a>
        </p>
      </section>

      <section className="landing-section">
        <h2>{t.whyTitle}</h2>
        <div className="partner-why">
          {t.why.map((w) => (
            <div key={w.title} className="card">
              <p className="partner-why-icon" aria-hidden>
                {w.icon}
              </p>
              <h3>{w.title}</h3>
              <p className="muted">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section">
        <h2>{t.howTitle}</h2>
        <ol className="steps">
          {t.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      {example && (
        <section className="landing-section">
          <h2>{t.earnTitle}</h2>
          <p>{fill(t.earnLine, { price: example.price, share: example.share })}</p>
          <PartnerCalc
            shareCents={example.shareCents}
            currency={example.currency}
            lang={base}
            t={{ label: t.calcLabel, month: t.calcMonth, year: t.calcYear, note: t.calcNote }}
          />
        </section>
      )}

      <section className="landing-section">
        <h2>{t.studentTitle}</h2>
        <ul className="landing-pillars">
          {t.student.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="landing-section">
        <h2>{t.faqTitle}</h2>
        {t.faq.map((f) => (
          <details key={f.q} className="faq">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <a className="cta cta-big" href={`/partners/join${q}`}>
        {t.cta} {arrow}
      </a>
      <p className="center small">
        <a href={`/partners/terms${q}`}>{t.termsLink}</a>
      </p>
    </main>
  );
}
