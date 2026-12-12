"use client";

import { useState } from "react";

/**
 * One lesson on a teacher's page. Nothing comes from YouTube until the learner presses play: no picture, no player,
 * no cookies (our privacy policy promises no tracking). Then the privacy-friendly player opens in place.
 */
export function VideoLesson({ id, title, number, play }: { id: string; title: string; number: number; play: string }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="card video-lesson">
      <div className="video-frame">
        {open ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" onClick={() => setOpen(true)} aria-label={`${play}: ${title}`}>
            <span className="video-number" aria-hidden>{number}</span>
            <span className="video-play" aria-hidden>▶</span>
          </button>
        )}
      </div>
      <strong dir="auto">{title}</strong>
    </li>
  );
}
