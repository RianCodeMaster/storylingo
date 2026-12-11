import { admin } from "@/lib/payments";
import { landing } from "@/lib/reminders";

/**
 * Unsubscribe (docs/herinneringen.md): the link at the bottom of every reminder (GET, back to the exam's page) and
 * the mail programs' one-click button (POST, List-Unsubscribe-Post). Stopping needs no login: the token in the
 * link is the proof. The row stays, with when it stopped, so a sign-up can show it was stopped.
 */
async function stop(token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
  const db = admin();
  const { data } = await db.from("exam_reminders").select("edition, exam, stopped_at").eq("token", token).maybeSingle();
  if (data && !data.stopped_at) await db.from("exam_reminders").update({ stopped_at: new Date().toISOString() }).eq("token", token);
  return data;
}

export async function GET(request: Request) {
  const row = await stop(new URL(request.url).searchParams.get("t") ?? "");
  return landing(request, row, row ? "stopped" : "unknown");
}

export async function POST(request: Request) {
  await stop(new URL(request.url).searchParams.get("t") ?? "");
  return new Response(null, { status: 200 });
}
