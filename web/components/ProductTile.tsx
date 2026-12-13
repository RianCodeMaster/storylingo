"use client";

import { useI18n } from "@/lib/i18n";
import { formatPrice, type Product } from "@/lib/products";
import ExamRow from "./ExamRow";

/**
 * A product as a line in the list of the start screen, after stories, phrases and words. Owned: it opens. Coming: "coming soon".
 * For sale: a lock and the price. Every state leads to the product's own page (/<edition>/p/<slug>).
 */
export function ProductTile({ product, owned }: { product: Product; owned: boolean }) {
  const { lang, dict, fill, edition, home } = useI18n();
  const text = product.texts[edition.base];
  if (!text) return null;
  // The lowest monthly price says the most at a glance ("6,99 € per month", or a one-off price as it is).
  const price = product.prices.find((p) => p.interval === "month") ?? product.prices[0];
  const sub = owned
    ? dict.product.owned
    : product.status === "coming" || !price
      ? dict.product.coming
      : price.interval === "month"
        ? fill(dict.plus.perMonthOf, { price: formatPrice(price, lang) })
        : formatPrice(price, lang);
  return (
    <ExamRow icon={text.icon} title={text.title} sub={sub} locked={!owned} href={`${home}/p/${product.slug}`} />
  );
}
