"use client";

import { useEffect, useState } from "react";
import type { PartnerTexts } from "@/app/(hub)/partners/texts";
import { addVideo, myVideos, type Partner, type PartnerVideo, removeVideo, setIntro } from "@/lib/partners";
import { youtubeId } from "@/lib/youtube";

/**
 * In a partner's overview: their video lessons. They paste a YouTube link and a title; the lessons make up their own
 * page (app/[edition]/teacher/[code]), which their link and QR code then open. Public once the owner approved it.
 */
export function PartnerVideos({ t, partner }: { t: PartnerTexts["videos"]; partner: Partner }) {
  const [videos, setVideos] = useState<PartnerVideo[] | null>(null);
  const [link, setLink] = useState("");
  const [title, setTitle] = useState("");
  const [intro, setIntroText] = useState(partner.intro ?? "");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    void myVideos().then((v) => live && setVideos(v)).catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const id = youtubeId(link);
  const page = `/${partner.edition}/teacher/${partner.code}`;

  /** Do one thing, then show the list as the database has it. */
  const change = async (work: () => Promise<void>) => {
    setBusy(true);
    setFailed(false);
    try {
      await work();
      setVideos(await myVideos());
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || title.trim().length < 2) return;
    if (await change(() => addVideo(id, title))) {
      setLink("");
      setTitle("");
    }
  };

  const saveIntro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await change(() => setIntro(intro))) setSaved(true);
  };

  return (
    <section className="card partner-videos">
      <h2>{t.title}</h2>
      <p className="small muted">{t.help}</p>
      {!!videos?.length &&
        (partner.videos_approved_at ? (
          <p>
            <a href={page} dir="ltr">{`qissio.com${page}`}</a>
          </p>
        ) : (
          <p className="small muted">⏳ {t.pending}</p>
        ))}

      {videos?.length ? (
        <ol className="partner-list">
          {videos.map((v, i) => (
            <li key={v.id}>
              <span dir="auto">{i + 1}. {v.title}</span>
              <a className="small" href={`https://youtu.be/${v.youtube_id}`} target="_blank" rel="noreferrer" dir="ltr">
                youtu.be/{v.youtube_id}
              </a>
              <button type="button" className="link small" disabled={busy} onClick={() => void change(() => removeVideo(v.id))}>
                {t.remove}
              </button>
            </li>
          ))}
        </ol>
      ) : (
        videos && <p className="muted">{t.none}</p>
      )}

      <form onSubmit={add} className="partner-fields">
        <label>
          <span className="small muted">{t.link}</span>
          <input value={link} dir="ltr" inputMode="url" placeholder="https://youtu.be/…" onChange={(e) => setLink(e.target.value)} />
        </label>
        {link.trim() && !id && <p className="small bad">{t.badLink}</p>}
        <label>
          <span className="small muted">{t.name}</span>
          <input value={title} dir="auto" maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <button className="cta" disabled={busy || !id || title.trim().length < 2}>{t.add}</button>
      </form>

      <form onSubmit={saveIntro} className="partner-fields">
        <label>
          <span className="small muted">{t.intro}</span>
          <textarea rows={3} dir="auto" maxLength={600} value={intro}
                    onChange={(e) => {
                      setIntroText(e.target.value);
                      setSaved(false);
                    }} />
        </label>
        <button className="cta cta-secondary" disabled={busy}>{saved ? `✓ ${t.saved}` : t.save}</button>
      </form>
      {failed && <p className="small bad">{t.failed}</p>}
    </section>
  );
}
