import type { SupabaseClient, User } from "@supabase/supabase-js";
import { PRODUCTS } from "./products";

/**
 * The owner's page (docs/beheer.md): learners, partners with their students, purchases and visitors, and the two things
 * the owner can do there (give Plus, make a teacher's video page public). Server only (app/api/beheer). One account
 * has `owner: true` in its app_metadata: only `storylingo.py owner <e-mail>` sets that, a learner cannot change it.
 */
export const isOwner = (user: User | null) =>
  !!user && !user.is_anonymous && !!user.email_confirmed_at && user.app_metadata?.owner === true;

const FRESH = 12 * 3600; // seconds

/**
 * Did this session start with a code in the last 12 hours? Learners stay signed in for months, which is right for
 * learning and wrong here: a browser left open somewhere must not open everyone's data. Supabase writes in the token
 * how and when someone signed in (`amr`); refreshing the session does not change that. Only call this with a token
 * Supabase has just accepted (learnerOf): the signature is not checked again here.
 */
export function signedInRecently(token: string, now = Date.now() / 1000): boolean {
  try {
    const { amr } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return amr.some((a: { method: string; timestamp: number }) => a.method !== "anonymous" && now - a.timestamp < FRESH);
  } catch {
    return false;
  }
}

export interface OwnerLearner {
  id: string;
  email: string | null;
  account: boolean; // false: no account, only exam reminders by e-mail
  since: string;
  seen: string | null;
  signedIn: string | null;
  tips: boolean;
  editions: { edition: string; level: string; campaign: string | null }[];
  stories: number; // finished
  examParts: number; // opened
  products: string[];
  partner: string | null;
  examDate: string | null;
}

export interface OwnerStudent {
  id: string;
  email: string | null; // null: came through the link and has no account
  joined: string | null; // null: added by the partner, not started yet
  seen: string | null;
  products: string[];
}

export interface OwnerPartner {
  code: string;
  name: string;
  email: string | null;
  edition: string;
  since: string;
  approved: boolean;
  videos: { id: string; title: string }[];
  videosApproved: boolean;
  payout: string | null;
  students: OwnerStudent[];
  earned: number; // cents, all time
  due: number; // payable now and not paid out yet
  currency: string;
}

export interface OwnerPurchase {
  id: string;
  who: string;
  product: string;
  edition: string | null;
  source: string;
  status: string;
  amount: number | null;
  currency: string | null;
  at: string;
  until: string | null;
}

export interface OwnerCampaign {
  edition: string;
  campaign: string;
  came: number;
  started: number;
  exam: number;
  offer: number;
  toPay: number;
  paid: number;
}

/** One answer from a game's end screen (docs/spel-alba.md): 3 😍, 2 🙂, 1 😕, and what could be better. */
export interface OwnerFeedback {
  id: number;
  game: string;
  part: number;
  lang: string;
  level: string | null;
  rating: number;
  text: string | null;
  at: string;
}

export interface OwnerOverview {
  learners: OwnerLearner[];
  partners: OwnerPartner[];
  purchases: OwnerPurchase[];
  visitors: OwnerCampaign[];
  feedback: OwnerFeedback[];
}

const PAGE = 1000; // the most the database hands out at once

type Page = PromiseLike<{ data: unknown; error: { message: string } | null }>;
/** Every row of a table, page after page. `ask` must give a fixed order, or pages could overlap. */
async function all<T>(ask: (from: number, to: number) => Page): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await ask(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

type Profile = { id: string; created_at: string; account_since: string | null; last_seen_at: string | null; marketing_consent: boolean };
type Own = { user_id: string; edition: string };

/** Everything the page shows; `since`: visitors from that moment on (null: all). */
export async function ownerOverview(db: SupabaseClient, since: string | null): Promise<OwnerOverview> {
  const [profiles, enrollments, sessions, exams, reminders, purchases, partners, students, videos, earnings, payouts, visits, users, feedback] =
    await Promise.all([
      all<Profile>((a, b) => db.from("profiles").select("id, created_at, account_since, last_seen_at, marketing_consent").order("id").range(a, b)),
      all<Own & { level: string; campaign: string | null }>((a, b) =>
        db.from("enrollments").select("user_id, edition, level, campaign").order("user_id").order("edition").range(a, b)),
      all<{ user_id: string }>((a, b) => db.from("sessions").select("id, user_id").not("completed_at", "is", null).order("id").range(a, b)),
      all<Own & { part: string }>((a, b) =>
        db.from("exam_starts").select("user_id, edition, part").order("user_id").order("edition").order("exam").order("part").range(a, b)),
      all<{ user_id: string; email: string; exam_date: string; created_at: string }>((a, b) =>
        db.from("exam_reminders").select("id, user_id, email, exam_date, created_at").not("confirmed_at", "is", null).is("stopped_at", null).order("id").range(a, b)),
      all<{ id: string; user_id: string; product: string; edition: string | null; source: string; status: string; amount: number | null; currency: string | null; created_at: string; valid_until: string | null }>((a, b) =>
        db.from("purchases").select("id, user_id, product, edition, source, status, amount, currency, created_at, valid_until").order("created_at", { ascending: false }).order("id").range(a, b)),
      all<{ id: string; user_id: string; code: string; name: string; edition: string; payout_method: string | null; payout_details: string | null; payout_name: string | null; payouts_approved_at: string | null; videos_approved_at: string | null; created_at: string }>((a, b) =>
        db.from("partners").select("*").order("created_at").order("id").range(a, b)),
      all<{ partner_id: string; user_id: string | null; email: string | null; joined_at: string | null }>((a, b) =>
        db.from("partner_students").select("id, partner_id, user_id, email, joined_at").order("id").range(a, b)),
      all<{ partner_id: string; youtube_id: string; title: string }>((a, b) =>
        db.from("partner_videos").select("id, partner_id, youtube_id, title").order("added_at").order("id").range(a, b)),
      all<{ partner_id: string; share: number; payable: boolean; currency: string }>((a, b) =>
        db.from("partner_earnings").select("payment_id, partner_id, share, payable, currency").order("payment_id").range(a, b)),
      all<{ partner_id: string; amount: number; currency: string }>((a, b) =>
        db.from("partner_payouts").select("id, partner_id, amount, currency").order("id").range(a, b)),
      all<Own & { campaign: string | null; product_seen_at: string | null; checkout_at: string | null }>((a, b) => {
        const q = db.from("visits").select("user_id, edition, campaign, product_seen_at, checkout_at").order("user_id").order("edition").range(a, b);
        return since ? q.gte("visited_at", since) : q;
      }),
      allUsers(db),
      // The newest 300 answers from the games' end screens.
      db.from("game_feedback").select("id, game, part, lang, level, rating, text, created_at").order("created_at", { ascending: false }).limit(300)
        .then(({ data, error }) => {
          if (error) throw new Error(error.message);
          return (data ?? []) as { id: number; game: string; part: number; lang: string; level: string | null; rating: number; text: string | null; created_at: string }[];
        }),
    ]);

  const profileOf = new Map(profiles.map((p) => [p.id, p]));
  const now = new Date().toISOString();
  const productsOf = (id: string) => [
    ...new Set(purchases.filter((p) => p.user_id === id && p.status === "active" && (!p.valid_until || p.valid_until > now)).map((p) => p.product)),
  ];
  const partnerName = new Map(partners.map((p) => [p.id, p.name]));
  const reminderOf = new Map(reminders.map((r) => [r.user_id, r]));

  const known = profiles.filter((p) => users.get(p.id)?.email || reminderOf.has(p.id));
  const learners = known
    .map((p): OwnerLearner => {
      const user = users.get(p.id);
      const belongs = students.find((s) => s.user_id === p.id);
      return {
        id: p.id,
        email: user?.email || reminderOf.get(p.id)?.email || null,
        account: !!user?.email,
        since: p.account_since ?? p.created_at,
        seen: p.last_seen_at,
        signedIn: user?.last_sign_in_at ?? null,
        tips: p.marketing_consent,
        editions: enrollments.filter((e) => e.user_id === p.id).map(({ edition, level, campaign }) => ({ edition, level, campaign })),
        stories: sessions.filter((s) => s.user_id === p.id).length,
        examParts: new Set(exams.filter((x) => x.user_id === p.id && !x.part.includes(":")).map((x) => `${x.edition}/${x.part}`)).size,
        products: productsOf(p.id),
        partner: belongs ? (partnerName.get(belongs.partner_id) ?? null) : null,
        examDate: reminderOf.get(p.id)?.exam_date ?? null,
      };
    })
    .sort((a, b) => b.since.localeCompare(a.since));

  const partnerRows = partners.map((p): OwnerPartner => {
    // Amounts in different currencies are never added up: the page shows the partner's main one, euro otherwise.
    const mine = earnings.filter((e) => e.partner_id === p.id);
    const currency = mine[0]?.currency ?? "eur";
    const sum = (rows: { n: number }[]) => rows.reduce((t, r) => t + r.n, 0);
    const same = mine.filter((e) => e.currency === currency);
    const paid = sum(payouts.filter((o) => o.partner_id === p.id && o.currency === currency).map((o) => ({ n: o.amount })));
    return {
      code: p.code,
      name: p.name,
      email: users.get(p.user_id)?.email ?? null,
      edition: p.edition,
      since: p.created_at,
      approved: !!p.payouts_approved_at,
      videos: videos.filter((v) => v.partner_id === p.id).map((v) => ({ id: v.youtube_id, title: v.title })),
      videosApproved: !!p.videos_approved_at,
      payout: p.payout_details ? `${p.payout_method}: ${p.payout_details}${p.payout_name ? ` (${p.payout_name})` : ""}` : null,
      students: students
        .filter((s) => s.partner_id === p.id)
        .map((s, i) => ({
          id: s.user_id ?? s.email ?? String(i),
          email: s.email ?? (s.user_id ? (users.get(s.user_id)?.email || null) : null),
          joined: s.joined_at,
          seen: s.user_id ? (profileOf.get(s.user_id)?.last_seen_at ?? null) : null,
          products: s.user_id ? productsOf(s.user_id) : [],
        }))
        .sort((a, b) => (b.joined ?? "").localeCompare(a.joined ?? "")),
      earned: sum(same.map((e) => ({ n: e.share }))),
      due: Math.max(0, sum(same.filter((e) => e.payable).map((e) => ({ n: e.share }))) - paid),
      currency,
    };
  });

  return {
    learners,
    partners: partnerRows,
    purchases: purchases.map((p) => ({
      id: p.id,
      who: users.get(p.user_id)?.email || "zonder account",
      product: p.product,
      edition: p.edition,
      source: p.source,
      status: p.status === "active" && p.valid_until && p.valid_until <= now ? "expired" : p.status,
      amount: p.amount,
      currency: p.currency,
      at: p.created_at,
      until: p.valid_until,
    })),
    visitors: campaigns(visits, enrollments, exams, purchases),
    feedback: feedback.map(({ created_at, ...f }) => ({ ...f, at: created_at })),
  };
}

/** How long a gift lasts; null: for good. */
export const GIFTS = { month: 1, year: 12, forever: null } as const;
export type GiftLength = keyof typeof GIFTS;

export type OwnerAction =
  | { do: "give"; user: string; product: string; length: GiftLength }
  | { do: "take-back"; purchase: string }
  | { do: "videos"; code: string; public: boolean };

/** What the owner can change; true when something did. A paid purchase is never touched here: that goes through Stripe. */
export async function ownerAct(db: SupabaseClient, action: OwnerAction): Promise<boolean> {
  if (action.do === "give") {
    const membership = PRODUCTS[action.product]?.kind === "membership";
    if (!membership || !Object.hasOwn(GIFTS, action.length)) return false;
    const { data } = await db.auth.admin.getUserById(action.user);
    if (!data.user?.email) return false;
    const months = GIFTS[action.length];
    const until = new Date();
    if (months) until.setMonth(until.getMonth() + months);
    const { error } = await db.from("purchases").insert({
      user_id: action.user, product: action.product, source: "gift", note: "via /beheer",
      valid_until: months ? until.toISOString() : null,
    });
    if (error) throw new Error(error.message);
    return true;
  }
  const changed =
    action.do === "take-back"
      ? await db.from("purchases").update({ status: "cancelled" }).eq("id", action.purchase)
          .in("source", ["gift", "manual"]).eq("status", "active").select("id")
      : action.do === "videos"
        ? await db.from("partners").update({ videos_approved_at: action.public ? new Date().toISOString() : null })
            .eq("code", action.code).select("id")
        : null;
  if (changed?.error) throw new Error(changed.error.message);
  return !!changed?.data.length;
}

/** Per edition and campaign: how many came and how far they got. Our own test visits (test-…) do not count. */
function campaigns(
  visits: (Own & { campaign: string | null; product_seen_at: string | null; checkout_at: string | null })[],
  enrollments: Own[],
  exams: Own[],
  purchases: { user_id: string; edition: string | null; source: string }[],
): OwnerCampaign[] {
  const key = (r: { user_id: string; edition: string | null }) => `${r.user_id}/${r.edition}`;
  const started = new Set(enrollments.map(key));
  const exam = new Set(exams.map(key));
  const paid = new Set(purchases.filter((p) => p.source === "stripe").map(key));
  const rows = new Map<string, OwnerCampaign>();
  for (const v of visits) {
    const campaign = v.campaign ?? "";
    if (campaign.startsWith("test-")) continue;
    const id = `${v.edition}/${campaign}`;
    const row = rows.get(id) ?? { edition: v.edition, campaign, came: 0, started: 0, exam: 0, offer: 0, toPay: 0, paid: 0 };
    row.came++;
    if (started.has(key(v))) row.started++;
    if (exam.has(key(v))) row.exam++;
    if (v.product_seen_at) row.offer++;
    if (v.checkout_at) row.toPay++;
    if (paid.has(key(v))) row.paid++;
    rows.set(id, row);
  }
  return [...rows.values()].sort((a, b) => b.came - a.came);
}

/** Every account with an address; the anonymous ones (one per browser) are left out at once. */
async function allUsers(db: SupabaseClient): Promise<Map<string, User>> {
  const found = new Map<string, User>();
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: PAGE });
    if (error) throw error;
    for (const u of data.users) if (u.email) found.set(u.id, u);
    if (data.users.length < PAGE) return found;
  }
}
