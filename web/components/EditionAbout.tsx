import { StoryList } from "@/components/Library";
import { TopicLinks } from "@/components/TopicPages";
import { publicStories, publicTopics } from "@/lib/catalog";
import type { Edition } from "@/lib/editions";
import type { Dictionary } from "@/lib/i18n";

/**
 * Below the welcome of an edition (or one of its tracks): what it is, how it works, the free stories, why it works and
 * the common questions, in plain server-rendered text. The welcome asks one question per screen and says little; who
 * is not convinced yet scrolls on, and a search engine reads what the page is about. Hidden once someone is learning.
 */
export async function EditionAbout({ edition, dict, title, text }: { edition: Edition; dict: Dictionary; title: string; text: string }) {
  const free = (await publicStories(edition.slug)).filter((s) => s.free).slice(0, 6);
  const topics = await publicTopics(edition.slug);
  return (
    <section className="about read">
      <h1>{title}</h1>
      <p>{text}</p>
      <section>
        <h2 className="section-title">{dict.landing.howTitle}</h2>
        <ol className="about-steps">{dict.landing.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      </section>
      {free.length > 0 && (
        <section>
          <h2 className="section-title">{dict.landing.storiesTitle}</h2>
          <StoryList edition={edition} dict={dict} stories={free} />
        </section>
      )}
      {topics.length > 0 && (
        <section>
          <h2 className="section-title">{dict.topicPages.overview}</h2>
          <TopicLinks edition={edition} dict={dict} topics={topics} />
        </section>
      )}
      <section>
        <h2 className="section-title">{dict.welcome.why}</h2>
        <ul className="about-why">
          {Object.values(dict.welcome.principles).map((p) => <li key={p.title}><strong>{p.title}.</strong> {p.line}</li>)}
        </ul>
      </section>
      <section>
        <h2 className="section-title">{dict.landing.faqTitle}</h2>
        {dict.landing.faq.map((f) => (
          <details key={f.q} className="faq">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>
    </section>
  );
}
