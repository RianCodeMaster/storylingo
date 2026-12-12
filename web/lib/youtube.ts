/**
 * The id of a YouTube video from whatever a teacher pastes: a watch link, youtu.be, a Short, a live or an embed link,
 * or the bare id. Null when it is none of these: only YouTube videos can be shown (docs/partners.md).
 */
export function youtubeId(input: string): string | null {
  const text = input.trim();
  const ID = /^[A-Za-z0-9_-]{11}$/;
  if (ID.test(text)) return text;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const [, first, second] = url.pathname.split("/");
  const id =
    host === "youtu.be"
      ? first
      : host === "youtube.com" || host === "youtube-nocookie.com"
        ? first === "watch"
          ? url.searchParams.get("v")
          : ["shorts", "live", "embed"].includes(first)
            ? second
            : null
        : null;
  return id && ID.test(id) ? id : null;
}
