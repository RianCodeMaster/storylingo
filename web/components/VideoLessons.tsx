"use client";

import { useState } from "react";

/**
 * Video lessons as a list, a teacher's or Qissio's own. Nothing comes from YouTube until the learner presses play: no
 * picture, no player, no cookies (our privacy policy promises no tracking). Then the privacy-friendly player opens
 * large, over the whole width; only one at a time, so two lessons never talk through each other.
 */
export function VideoLessons({ videos, play }: {
  videos: { id: string; title: string; tall?: boolean }[]; // tall: filmed upright (a Short), so the player is too
  play: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ol className="video-lessons">
      {videos.map(({ id, title, tall }, i) =>
        id === open ? (
          <li key={id} className="card video-lesson video-open" ref={(li) => li?.scrollIntoView({ block: "center", behavior: "smooth" })}>
            <div className={tall ? "video-frame video-tall" : "video-frame"}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
                title={title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <strong dir="auto">{title}</strong>
          </li>
        ) : (
          <li key={id} className="card video-lesson">
            <div className="video-frame">
              <button type="button" onClick={() => setOpen(id)} aria-label={`${play}: ${title}`}>
                <span className="video-number" aria-hidden>{i + 1}</span>
                <span className="video-play" aria-hidden>▶</span>
              </button>
            </div>
            <strong dir="auto">{title}</strong>
          </li>
        ),
      )}
    </ol>
  );
}
