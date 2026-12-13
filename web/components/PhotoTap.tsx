"use client";

import { useState } from "react";
import { type Exam, type PhotoPart, type PhotoTexts, photoUrl, type Topic } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { feedback, speak } from "@/lib/speech";
import ActionBar from "./ActionBar";
import { useCountExamStart } from "./RecordExamStart";
import { Spoken } from "./takes";

const HOW_MANY = 4;

/** The sentences of the easy start: the first ones that describe the photo. */
export const tapLines = (topic: Topic) => topic.lines.slice(0, HOW_MANY);

/**
 * The easy start for someone who comes from an ad (components/ExamTrial.tsx): no microphone, only looking, listening
 * and tapping. A sentence about the photo (heard and read) and two meanings; the wrong one is the meaning of another
 * sentence about the same photo, so any exam with a photo part has this without extra content. The first tap counts
 * as starting the part, the last one as `<part>:tapped` (docs/campagnes.md).
 */
export default function PhotoTap({ exam, part, texts, topic, onDone }: {
  exam: Exam;
  part: PhotoPart;
  texts: PhotoTexts;
  topic: Topic;
  onDone: (right: number) => void;
}) {
  const { dict, fill } = useI18n();
  const T = texts.topics[topic.key];
  const lines = tapLines(topic);
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const countStart = useCountExamStart(exam.id, part.key);
  const countTapped = useCountExamStart(exam.id, `${part.key}:tapped`);

  const line = lines[i];
  const other = lines[(i + 2) % lines.length];
  // The right one is not always in the same place, but the same for everyone (also on the server).
  const options = i % 3 === 0 ? [other, line] : [line, other];

  function choose(key: string) {
    if (chosen) return;
    if (i === 0) countStart();
    if (i === lines.length - 1) countTapped();
    setChosen(key);
    const good = key === line.key;
    if (good) setRight(right + 1);
    feedback(good, exam.target);
  }

  function next() {
    if (i + 1 === lines.length) return onDone(right);
    setI(i + 1);
    setChosen(null);
    speak(lines[i + 1].text, exam.target);
  }

  return (
    <>
      <div className="card photo-tap">
        <div className="photo-tap-head">
          <strong>{dict.exam.tapTitle}</strong>
          <span className="small muted">{fill(dict.exam.tapCount, { n: i + 1, total: lines.length })}</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- a static picture from public/ */}
        <img className="exam-photo" src={photoUrl(exam, topic)} alt={T.title} />
        <Spoken text={line.text} language={exam.target} />
        <div className="photo-tap-options">
          {options.map((o) => (
            <button
              key={o.key}
              type="button"
              disabled={!!chosen}
              className={chosen && o.key === line.key ? "correct" : chosen === o.key ? "wrong" : ""}
              onClick={() => choose(o.key)}
            >
              {T.lines[o.key]}
            </button>
          ))}
        </div>
        {i === 0 && !chosen && <p className="small muted">{dict.exam.tapHint}</p>}
      </div>
      {chosen && (
        <ActionBar>
          <span />
          <button type="button" className="primary action-main" onClick={next}>{dict.exam.tapNext} →</button>
        </ActionBar>
      )}
    </>
  );
}
