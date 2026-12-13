import { headers } from "next/headers";
import ar from "@/dictionaries/ar.json";
import en from "@/dictionaries/en.json";
import nl from "@/dictionaries/nl.json";
import { publicEditions } from "@/lib/catalog";
import { direction, LANGUAGES, script } from "@/lib/locales";
import { formatPrice, plusOf } from "@/lib/products";
import { guessBase } from "@/lib/visitor";

/**
 * The partner pages (docs/partners.md) are for teachers, not learners, so they stand outside every edition: in the
 * language of the browser, or the one picked at the top (?lang=…). Texts: `partners` in the dictionaries.
 */

const DICTS = { ar, en, nl } as const;
export type PartnerTexts = (typeof en)["partners"];
export const PARTNER_LANGS = Object.keys(DICTS) as (keyof typeof DICTS)[];

export interface PartnerPage {
  base: string;
  dir: "ltr" | "rtl";
  script: string;
  t: PartnerTexts;
  login: (typeof en)["account"]; // the login form's texts, the same as in the app
  langs: { code: string; name: string }[];
}

export async function partnerPage(searchParams: Promise<Record<string, string | string[] | undefined>>): Promise<PartnerPage> {
  const asked = (await searchParams).lang;
  const h = await headers();
  const guessed = guessBase(h.get("accept-language"), h.get("x-vercel-ip-country"));
  const base = [asked, guessed].find((b): b is keyof typeof DICTS => typeof b === "string" && b in DICTS) ?? "en";
  return {
    base,
    dir: direction(base) === "rtl" ? "rtl" : "ltr",
    script: script(base),
    t: DICTS[base].partners,
    login: DICTS[base].account,
    langs: PARTNER_LANGS.map((code) => ({ code, name: LANGUAGES[code].name })),
  };
}

/** Editions a partner's students can learn with, named in this page's language ("Duits, uitleg in het Arabisch"). */
export function partnerEditions(base: string): { slug: string; label: string }[] {
  const lang = (DICTS[base as keyof typeof DICTS] ?? en).seo.lang as Record<string, string>;
  const native = (code: string) => LANGUAGES[code]?.name ?? code;
  return publicEditions()
    .sort((a, b) => a.target.localeCompare(b.target) || a.base.localeCompare(b.base))
    .map((e) => ({ slug: e.slug, label: `${lang[e.target] ?? e.target} · ${native(e.base)}` }));
}

/**
 * What a partner earns per student per month, for the page's example: 30% of the monthly Plus price without VAT.
 * VAT differs per country; 21% (the Netherlands) is the highest of our markets, so the example never promises too much.
 */
export function partnerExample(base: string): { price: string; share: string; shareCents: number; currency: string } | null {
  const edition = publicEditions().find((e) => e.base === base) ?? publicEditions()[0];
  const month = edition && plusOf(edition)?.prices.find((p) => p.interval === "month");
  if (!month) return null;
  const shareCents = Math.floor((month.amount / 1.21) * 0.3);
  return {
    price: formatPrice(month, base),
    share: formatPrice({ ...month, amount: shareCents }, base),
    shareCents,
    currency: month.currency,
  };
}
