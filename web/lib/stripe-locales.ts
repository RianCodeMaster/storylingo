/**
 * The languages Stripe's own payment page can show (docs/stripe.md). An app language that is not here (Arabic, for
 * one) gets Stripe's page in English, chosen on purpose instead of left to the browser, and the app explains that
 * page in the learner's own language before they go there (dict.pay.stripeOther).
 */
const STRIPE_LOCALES = new Set([
  "bg", "cs", "da", "de", "el", "en", "es", "et", "fi", "fil", "fr", "hr", "hu", "id", "it", "ja", "ko", "lt", "lv",
  "ms", "mt", "nb", "nl", "pl", "pt", "ro", "ru", "sk", "sl", "sv", "th", "tr", "vi", "zh",
]);

export function stripeSpeaks(lang: string | undefined): boolean {
  return !!lang && STRIPE_LOCALES.has(lang);
}

/** The language for Stripe's page: the app's own when Stripe has it, otherwise English. */
export function stripeLocale(lang: string | undefined) {
  return (stripeSpeaks(lang) ? lang : "en") as "en";
}
