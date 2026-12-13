import { supabase } from "./supabase";
import type { MyTeacher } from "./teacher";

/**
 * The partner program (docs/partners.md), as the partner sees it: their row, their students and their earnings.
 * Everything goes through database functions (supabase/migrations/…_partners.sql), so a partner only ever reaches
 * their own data and cannot change a share or another partner's students.
 */

export interface Partner {
  id: string;
  code: string;
  name: string;
  edition: string;
  payout_method: "iban" | "paypal" | null;
  payout_details: string | null;
  payout_name: string | null;
  payouts_approved_at: string | null;
  intro: string | null; // shown on their page with video lessons
  videos_approved_at: string | null; // null: the owner has not looked at that page yet, so it is not public
}

export interface PartnerVideo {
  id: string;
  youtube_id: string;
  title: string;
}

export interface PartnerStudent {
  email: string | null; // only for students the partner added by address
  joined_at: string | null;
  last_active: string | null;
}

export interface PartnerMonth {
  month: string;
  payments: number;
  earned: number; // cents
  payable: number;
  paid_out: number;
  currency: string;
}

/** The teacher this learner belongs to, with a page of video lessons; null: none. */
export async function myTeacher(): Promise<MyTeacher | null> {
  const { data } = await supabase().auth.getSession();
  if (!data.session) return null;
  const response = await fetch("/api/teacher", { headers: { authorization: `Bearer ${data.session.access_token}` } });
  return response.ok ? response.json() : null;
}

/** A partner link: the same short address as a video code (web/proxy.ts). */
export const partnerLink = (code: string) => `${window.location.origin}/v/${code}`;

/** Turn what someone types into a valid code: lower case, letters, digits and dashes, starting with p-. */
export function toCode(input: string): string {
  const body = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/^p-/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28)
    .replace(/-+$/, "");
  return body ? `p-${body}` : "";
}

export async function myPartner(): Promise<Partner | null> {
  const { data } = await supabase().from("partners").select("*").maybeSingle();
  return (data as Partner | null) ?? null;
}

export async function codeFree(code: string): Promise<boolean> {
  const { data } = await supabase().rpc("partner_code_free", { p_code: code });
  return !!data;
}

export async function becomePartner(name: string, code: string, edition: string): Promise<Partner> {
  const { data, error } = await supabase().rpc("become_partner", { p_name: name, p_code: code, p_edition: edition });
  if (error) throw error;
  return data as Partner;
}

export async function updatePartner(name: string, method: string, details: string, holder: string): Promise<Partner> {
  const { data, error } = await supabase().rpc("partner_update", {
    p_name: name,
    p_payout_method: method,
    p_payout_details: details,
    p_payout_name: holder,
  });
  if (error) throw error;
  return data as Partner;
}

/** Addresses from free text: one per line or separated by commas, semicolons or spaces. */
export const emailsIn = (text: string) =>
  [...new Set(text.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];

export async function addStudents(emails: string[]): Promise<number> {
  const { data, error } = await supabase().rpc("partner_add_students", { p_emails: emails });
  if (error) throw error;
  return (data as number) ?? 0;
}

export async function removeStudent(email: string): Promise<void> {
  const { error } = await supabase().rpc("partner_remove_student", { p_email: email });
  if (error) throw error;
}

export async function myStudents(): Promise<PartnerStudent[]> {
  const { data, error } = await supabase().rpc("partner_students_list");
  if (error) throw error;
  return (data as PartnerStudent[]) ?? [];
}

export async function myMonths(): Promise<PartnerMonth[]> {
  const { data, error } = await supabase().rpc("partner_months");
  if (error) throw error;
  return (data as PartnerMonth[]) ?? [];
}

/** Their video lessons, in the order they were added (supabase/migrations/…_partner_videos.sql). */
export async function myVideos(): Promise<PartnerVideo[]> {
  const { data, error } = await supabase().rpc("partner_videos_list");
  if (error) throw error;
  return (data as PartnerVideo[]) ?? [];
}

export async function addVideo(youtubeId: string, title: string): Promise<void> {
  const { error } = await supabase().rpc("partner_add_video", { p_youtube_id: youtubeId, p_title: title });
  if (error) throw error;
}

export async function removeVideo(id: string): Promise<void> {
  const { error } = await supabase().rpc("partner_remove_video", { p_id: id });
  if (error) throw error;
}

export async function setIntro(intro: string): Promise<void> {
  const { error } = await supabase().rpc("partner_set_intro", { p_intro: intro });
  if (error) throw error;
}
