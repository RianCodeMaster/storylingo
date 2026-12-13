"""Writes stories into the database. Uses a direct Postgres connection, which bypasses RLS like the service role."""
import os

import psycopg
from psycopg.types.json import Jsonb

import phrases as phrases_mod
from models import Brief, Localization, Scene, Story

DATABASE_URL = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:54322/postgres")


def connect() -> psycopg.Connection:
    return psycopg.connect(DATABASE_URL)


def sync_languages(languages: dict) -> list[str]:
    """Make the languages table match content/languages. Returns what changed."""
    changes = []
    with connect() as conn, conn.cursor() as cur:
        for code, lang in languages.items():
            row = (lang.name, lang.direction, lang.is_base, lang.is_target)
            cur.execute("select name, direction, is_base, is_target from languages where code = %s", (code,))
            old = cur.fetchone()
            if old == row:
                continue
            cur.execute(
                """insert into languages (code, name, direction, is_base, is_target) values (%s, %s, %s, %s, %s)
                   on conflict (code) do update set name = excluded.name, direction = excluded.direction,
                     is_base = excluded.is_base, is_target = excluded.is_target""",
                (code, *row),
            )
            changes.append(f"language {code}: {'new' if old is None else 'updated'}")
    return changes


def sync_phrases(language: str, sets: dict, meanings: dict[str, dict[str, str]], dry_run: bool = False) -> list[str]:
    """
    Make the phrases of one target language match content/phrases/<language>/: a lexeme (kind 'phrase') per phrase,
    its level and place in `phrases`, its meaning per base language in lexeme_glosses. A phrase removed from the files
    leaves the section; its lexeme stays, so learners keep what they practised.
    """
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """select l.text, p.level, p.position, p.topics, p.topic_rank from phrases p
               join lexemes l on l.id = p.lexeme_id where l.language_code = %s""",
            (language,),
        )
        old = {text: (str(level), position, list(topics), rank) for text, level, position, topics, rank in cur.fetchall()}
        wanted = {}
        for level, items in sets.items():
            # The place within each topic (phrases.topic_ranks): the free tier opens a topic's first few.
            for position, (phrase, rank) in enumerate(zip(items, phrases_mod.topic_ranks(items)), 1):
                wanted[phrase.text] = (level, position, list(phrase.topics), rank)
        changed = sum(1 for t, v in wanted.items() if old.get(t) != v)
        removed = [t for t in old if t not in wanted]
        for text, (level, position, topics, rank) in wanted.items():
            cur.execute(
                """insert into lexemes (language_code, kind, text, cefr_level) values (%s, 'phrase', %s, %s)
                   on conflict (language_code, text) do update set text = excluded.text returning id""",
                (language, text, level),
            )
            lexeme_id = cur.fetchone()[0]
            cur.execute(
                """insert into phrases (lexeme_id, level, position, topics, topic_rank) values (%s, %s, %s, %s, %s)
                   on conflict (lexeme_id) do update set level = excluded.level, position = excluded.position,
                     topics = excluded.topics, topic_rank = excluded.topic_rank""",
                (lexeme_id, level, position, topics, rank),
            )
            for base, found in meanings.items():
                if gloss := found.get(text):
                    cur.execute(
                        """insert into lexeme_glosses (lexeme_id, base_language, gloss) values (%s, %s, %s)
                           on conflict (lexeme_id, base_language) do update set gloss = excluded.gloss""",
                        (lexeme_id, base, gloss),
                    )
        if removed:
            cur.execute(
                """delete from phrases p using lexemes l
                   where l.id = p.lexeme_id and l.language_code = %s and l.text = any(%s)""",
                (language, removed),
            )
        if dry_run:
            conn.rollback()
    changes = []
    if changed:
        changes.append(f"{changed} phrases new or moved")
    if removed:
        changes.append(f"{len(removed)} phrases removed")
    return changes


def sync_words(language: str, sets: dict, meanings: dict, dry_run: bool = False) -> list[str]:
    """
    Make the word trainer of one target language match content/words/<language>/ (words.py): a lexeme (kind 'word')
    per word, shared with the stories' glossary when it is the same word, its level, place, topics and example in
    `words`, its meaning and translated example per base language in lexeme_glosses. A word removed from the files
    leaves the trainer; its lexeme stays, so learners keep what they practised.
    """
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """select l.text, w.level, w.position, w.topics, w.topic_rank, w.example from words w
               join lexemes l on l.id = w.lexeme_id where l.language_code = %s""",
            (language,),
        )
        old = {r[0]: (str(r[1]), r[2], list(r[3]), r[4], r[5]) for r in cur.fetchall()}
        cur.execute(
            """select l.text, g.base_language, g.gloss, g.example from words w join lexemes l on l.id = w.lexeme_id
               join lexeme_glosses g on g.lexeme_id = l.id where l.language_code = %s""",
            (language,),
        )
        old_glosses = {(r[0], r[1]): (r[2], r[3]) for r in cur.fetchall()}
        wanted = {}
        for level, items in sets.items():
            for position, (word, rank) in enumerate(zip(items, phrases_mod.topic_ranks(items)), 1):
                wanted[word.text] = (level, position, list(word.topics), rank, word.example)
        changed = sum(1 for t, v in wanted.items() if old.get(t) != v)
        # A word a story also glosses keeps the story's meaning (it fits the story); the list adds its example.
        glossed = sum(
            1 for base, found in meanings.items() for t, m in found.items()
            if t in wanted and ((t, base) not in old_glosses or old_glosses[(t, base)][1] != m.example))
        removed = [t for t in old if t not in wanted]
        for text, (level, position, topics, rank, example) in wanted.items():
            # A word a story already brought in keeps its level from there (the lexeme is shared).
            cur.execute(
                """insert into lexemes (language_code, kind, text, cefr_level) values (%s, 'word', %s, %s)
                   on conflict (language_code, text) do update set text = excluded.text returning id""",
                (language, text, level),
            )
            lexeme_id = cur.fetchone()[0]
            cur.execute(
                """insert into words (lexeme_id, level, position, topics, topic_rank, example)
                   values (%s, %s, %s, %s, %s, %s)
                   on conflict (lexeme_id) do update set level = excluded.level, position = excluded.position,
                     topics = excluded.topics, topic_rank = excluded.topic_rank, example = excluded.example""",
                (lexeme_id, level, position, topics, rank, example),
            )
            for base, found in meanings.items():
                if m := found.get(text):
                    cur.execute(
                        """insert into lexeme_glosses (lexeme_id, base_language, gloss, example) values (%s, %s, %s, %s)
                           on conflict (lexeme_id, base_language) do update set example = excluded.example""",
                        (lexeme_id, base, m.meaning, m.example),
                    )
        if removed:
            cur.execute(
                """delete from words w using lexemes l
                   where l.id = w.lexeme_id and l.language_code = %s and l.text = any(%s)""",
                (language, removed),
            )
        if dry_run:
            conn.rollback()
    changes = []
    if changed:
        changes.append(f"{changed} words new or moved")
    if glossed:
        changes.append(f"{glossed} meanings new or changed")
    if removed:
        changes.append(f"{len(removed)} words removed")
    return changes


def redo_core_word_audio(language: str | None = None) -> int:
    """
    Mark the recordings of the stories' core words (the word cards before a story) as out of date, so the next
    `media <story> elevenlabs audio` speaks them again. For a fix in how words are spoken (the language sent along,
    2026-11): only these, not every tappable word or phrase. Returns how many were marked.
    """
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """update assets a set fingerprint = 'redo'
               from lexemes l
               where a.id = l.audio_asset_id
                 and exists (select 1 from story_words w where w.lexeme_id = l.id)
                 and (%s::text is null or l.language_code = %s)
                 and a.fingerprint is distinct from 'redo'""",
            (language, language),
        )
        return cur.rowcount


def phrase_plan(language: str) -> list[tuple[str, str, str | None]]:
    """Every phrase of a language: (lexeme id, text, fingerprint of its audio or None)."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """select l.id, l.text, a.fingerprint from phrases p join lexemes l on l.id = p.lexeme_id
               left join assets a on a.id = l.audio_asset_id
               where l.language_code = %s order by p.level, p.position""",
            (language,),
        )
        return [(str(r[0]), r[1], r[2]) for r in cur.fetchall()]


def word_plan(language: str) -> list[tuple[str, str, str | None]]:
    """Every word of the word trainer (content/words): (lexeme id, text, fingerprint of its audio or None)."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """select l.id, l.text, a.fingerprint from words w join lexemes l on l.id = w.lexeme_id
               left join assets a on a.id = l.audio_asset_id
               where l.language_code = %s order by w.level, w.position""",
            (language,),
        )
        return [(str(r[0]), r[1], r[2]) for r in cur.fetchall()]


def sync_editions(editions: dict) -> list[str]:
    """Make the editions table match content/editions. One removed from the files becomes a draft (learners may be
    enrolled in it, so its row stays)."""
    changes = []
    with connect() as conn, conn.cursor() as cur:
        cur.execute("select slug, status, base_language, target_language, name from editions")
        old = {r[0]: r[1:] for r in cur.fetchall()}
        for slug, e in editions.items():
            row = (e.status, e.base, e.target, e.name)
            if old.pop(slug, None) == row:
                continue
            cur.execute(
                """insert into editions (slug, status, base_language, target_language, name) values (%s, %s, %s, %s, %s)
                   on conflict (slug) do update set status = excluded.status, base_language = excluded.base_language,
                     target_language = excluded.target_language, name = excluded.name""",
                (slug, *row),
            )
            changes.append(f"edition {slug}")
        for slug, (status, *_) in old.items():
            if status != "draft":
                cur.execute("update editions set status = 'draft' where slug = %s", (slug,))
                changes.append(f"edition {slug}: no longer in content/editions, now draft")
    return changes


def sync_products(products: dict) -> list[str]:
    """
    Make the products table match content/products, then mark which stories belong to which product (the database
    lets only owners read those). A product removed from the files becomes a draft: purchases may point at it.
    """
    changes = []
    with connect() as conn, conn.cursor() as cur:
        cur.execute("select slug, status, kind, visibility, editions, prices, targets, free from products")
        old = {r[0]: (r[1], r[2], r[3], r[4], r[5], sorted(r[6]), r[7]) for r in cur.fetchall()}
        for slug, p in products.items():
            row = (p.status, p.kind, p.visibility, p.editions, [x.model_dump() for x in p.prices], sorted(p.targets()),
                   p.free.model_dump() if p.free else None)
            if old.pop(slug, None) == row:
                continue
            cur.execute(
                """insert into products (slug, status, kind, visibility, editions, prices, targets, free)
                   values (%s, %s, %s, %s, %s, %s, %s, %s)
                   on conflict (slug) do update set status = excluded.status, kind = excluded.kind,
                     visibility = excluded.visibility, editions = excluded.editions, prices = excluded.prices,
                     targets = excluded.targets, free = excluded.free""",
                (slug, *row[:4], Jsonb(row[4]), row[5], Jsonb(row[6]) if row[6] else None),
            )
            changes.append(f"product {slug}")
        for slug, (status, *_) in old.items():
            if status != "draft":
                cur.execute("update products set status = 'draft' where slug = %s", (slug,))
                changes.append(f"product {slug}: no longer in content/products, now draft")
        # Which product each story belongs to: the one claiming one of its tags in its language (products.py
        # makes sure there is at most one).
        cur.execute("select id, slug, language_code, tags, product from stories")
        for story_id, slug, language, tags, current in cur.fetchall():
            owner = next((p.slug for p in products.values()
                          if p.kind == "stories" and language in p.targets() and set(tags) & set(p.tags)), None)
            if owner != current:
                cur.execute("update stories set product = %s where id = %s", (owner, story_id))
                changes.append(f"story {slug}: " + (f"now part of {owner}" if owner else f"no longer part of {current}"))
        # Which stories are free: in a language with a membership (not a draft), the first `stories_per_level` per
        # level, in the order learners meet them (as the app lists them: by publication), plus the ones the product
        # names (`stories_also`); elsewhere all of them.
        limits = {t: p.free.stories_per_level for p in products.values()
                  if p.kind == "membership" and p.status != "draft" and p.free for t in p.targets()}
        also = {s for p in products.values() if p.kind == "membership" and p.free for s in p.free.stories_also}
        cur.execute("""select id, slug, language_code, cefr_level, free from stories
                       where status = 'published' and product is null order by published_at, slug""")
        rank: dict[tuple[str, str], int] = {}
        for story_id, slug, language, level, current in cur.fetchall():
            n = rank[language, level] = rank.get((language, level), 0) + 1
            free = language not in limits or n <= limits[language] or slug in also
            if free != current:
                cur.execute("update stories set free = %s where id = %s", (free, story_id))
                changes.append(f"story {slug}: " + ("free" if free else "Plus"))
    return changes


def find_learner(who: str) -> tuple[str, str | None]:
    """A learner by e-mail address or by id (an anonymous learner has no address yet): (id, address)."""
    with connect() as conn, conn.cursor() as cur:
        column = "email" if "@" in who else "id::text"
        cur.execute(f"select id, email from auth.users where lower({column}) = lower(%s)", (who,))
        row = cur.fetchone()
    if not row:
        raise SystemExit(f"No learner '{who}' (an e-mail address, or the id from the app's test tools).")
    return str(row[0]), row[1]


def grant(user_id: str, product: str, source: str, valid_until: str | None, note: str | None) -> None:
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            "insert into purchases (user_id, product, source, valid_until, note) values (%s, %s, %s, %s, %s)",
            (user_id, product, source, valid_until, note),
        )


def revoke(user_id: str, product: str) -> int:
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            "update purchases set status = 'cancelled' where user_id = %s and product = %s and status = 'active'",
            (user_id, product),
        )
        return cur.rowcount


def purchases(product: str | None = None) -> list[tuple]:
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """select p.created_at, coalesce(u.email, p.user_id::text), p.product, p.source, p.status, p.amount,
                      p.currency, p.valid_until, p.note
               from purchases p left join auth.users u on u.id = p.user_id
               where %(p)s::text is null or p.product = %(p)s order by p.created_at desc""",
            {"p": product},
        )
        return cur.fetchall()


def set_owner(email: str, on: bool) -> int:
    """May this account open the owner's page (docs/beheer.md)? app_metadata: learners cannot write it themselves.
    There is one owner: giving it to an account takes it from any other."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute("update auth.users set raw_app_meta_data = case when %s then coalesce(raw_app_meta_data, '{}') || "
                    "'{\"owner\": true}' else coalesce(raw_app_meta_data, '{}') - 'owner' end "
                    "where lower(email) = lower(%s) and email_confirmed_at is not null", (on, email))
        changed = cur.rowcount
        if on and changed:
            cur.execute("update auth.users set raw_app_meta_data = raw_app_meta_data - 'owner' "
                        "where raw_app_meta_data ? 'owner' and lower(email) <> lower(%s)", (email,))
        return changed


def partners_overview() -> list[tuple]:
    """Per partner (docs/partners.md): code, name, edition, address, students joined and still invited, whether their
    payouts are approved and payout details are filled in."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """select pa.code, pa.name, pa.edition, u.email,
                      count(s.id) filter (where s.user_id is not null),
                      count(s.id) filter (where s.user_id is null),
                      pa.payouts_approved_at is not null, pa.payout_method, pa.payout_details, pa.payout_name
               from partners pa join auth.users u on u.id = pa.user_id
               left join partner_students s on s.partner_id = pa.id
               group by pa.id, u.email order by pa.created_at""")
        return cur.fetchall()


def partner_months(month: str) -> list[tuple]:
    """Per partner and currency for one month (YYYY-MM): payments, earned, payable now, already paid out."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """select pa.code, e.currency, count(*), sum(e.share), sum(e.share) filter (where e.payable),
                      coalesce(max(o.amount), 0), pa.payouts_approved_at is not null
               from partner_earnings e join partners pa on pa.id = e.partner_id
               left join partner_payouts o on o.partner_id = pa.id and o.currency = e.currency
                                         and o.month = to_date(%(m)s, 'YYYY-MM')
               where to_char(e.paid_at, 'YYYY-MM') = %(m)s
               group by pa.code, e.currency, pa.payouts_approved_at order by pa.code""",
            {"m": month})
        return cur.fetchall()


def partner_approve(code: str) -> int:
    with connect() as conn, conn.cursor() as cur:
        cur.execute("update partners set payouts_approved_at = coalesce(payouts_approved_at, now()) where code = %s",
                    (code,))
        return cur.rowcount


def partner_videos_approve(code: str) -> int:
    with connect() as conn, conn.cursor() as cur:
        cur.execute("update partners set videos_approved_at = coalesce(videos_approved_at, now()) where code = %s",
                    (code,))
        return cur.rowcount


def partner_videos(code: str) -> list[tuple]:
    """A partner's video lessons as their page shows them, to look at before approving it."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute("""select v.title, v.youtube_id, pa.edition, pa.intro, pa.videos_approved_at is not null
                       from partner_videos v join partners pa on pa.id = v.partner_id
                       where pa.code = %s order by v.added_at""", (code,))
        return cur.fetchall()


def partner_paid(code: str, month: str, cents: int, note: str | None) -> int:
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """insert into partner_payouts (partner_id, month, amount, note)
               select id, to_date(%s, 'YYYY-MM'), %s, %s from partners where code = %s
               on conflict (partner_id, month, currency) do update set amount = excluded.amount, note = excluded.note,
                                                                       paid_at = now()""",
            (month, cents, note, code))
        return cur.rowcount


def payment_refunded(stripe_id: str) -> int:
    """A refunded payment (Stripe invoice in_… or checkout session cs_…) no longer earns a partner anything."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute("update payments set refunded = true where stripe_invoice = %(i)s or stripe_session = %(i)s",
                    {"i": stripe_id})
        return cur.rowcount


def sync_pairs(pairs: dict[tuple[str, str], str]) -> list[str]:
    """Make language_pairs follow the editions: a pair without an edition goes back to planned."""
    changes = []
    with connect() as conn, conn.cursor() as cur:
        cur.execute("select base_language, target_language, status from language_pairs")
        old = {(b, t): s for b, t, s in cur.fetchall()}
        for (base, target), status in {**{k: "planned" for k in old}, **pairs}.items():
            if old.get((base, target)) == status:
                continue
            cur.execute(
                """insert into language_pairs (base_language, target_language, status) values (%s, %s, %s)
                   on conflict (base_language, target_language) do update set status = excluded.status""",
                (base, target, status),
            )
            changes.append(f"pair {base}->{target}: {old.get((base, target), 'new')} -> {status}")
    return changes


def sync_story(doc, dry_run: bool = False) -> list[str]:
    """
    Make the database copy of one story match its files (content.StoryDoc), in place and in one transaction.
    With dry_run the transaction is rolled back: only the list of what would change comes back (for check).

    Scenes and questions are matched by key, so a changed text updates the same row: answers, lookups and media
    stay attached. A question removed from the file after learners answered it is hidden (retired), not deleted.
    Returns what changed, for the person running sync.
    """
    brief, story = doc.brief, doc.story
    changes = []
    with connect() as conn, conn.cursor() as cur:
        cur.execute("select id, title, status, cefr_level, tags from stories where slug = %s", (doc.slug,))
        row = cur.fetchone()

        # Concepts and gestures are shared across stories and languages: upsert by key.
        gestures = {g.concept: g for g in story.gestures}
        lexeme_ids = {}
        for t in brief.targets:
            concept_id = None
            if t.concept:
                cur.execute(
                    "insert into concepts (key) values (%s) on conflict (key) do update set key = excluded.key returning id",
                    (t.concept,),
                )
                concept_id = cur.fetchone()[0]
                if g := gestures.get(t.concept):
                    # Keep an existing gesture: the learner's body memory must stay the same.
                    cur.execute(
                        "insert into gestures (concept_id, emoji) values (%s, %s) on conflict (concept_id) do nothing",
                        (concept_id, g.emoji),
                    )
            cur.execute(
                """insert into lexemes (language_code, concept_id, kind, text, cefr_level)
                   values (%s, %s, %s, %s, %s)
                   on conflict (language_code, text) do update set concept_id = coalesce(lexemes.concept_id, excluded.concept_id)
                   returning id""",
                (brief.language, concept_id, t.kind, t.text, brief.level),
            )
            lexeme_ids[t.text] = cur.fetchone()[0]

        generation = Jsonb({"brief": brief.model_dump(), **doc.generation})
        if row is None:
            cur.execute(
                """insert into stories (slug, language_code, cefr_level, title, status, tags, generation, published_at)
                   values (%s, %s, %s, %s, %s, %s, %s, case when %s = 'published' then now() end) returning id""",
                (doc.slug, brief.language, brief.level, story.title, doc.status, doc.tags, generation, doc.status),
            )
            story_id = cur.fetchone()[0]
            changes.append("new story")
        else:
            story_id = row[0]
            if row[1:] != (story.title, doc.status, brief.level, doc.tags):
                changes.append("story details" + (f" ({row[2]} -> {doc.status})" if row[2] != doc.status else ""))
            cur.execute(
                """update stories set language_code = %s, cefr_level = %s, title = %s, status = %s, tags = %s,
                     generation = %s,
                     published_at = case when %s = 'published' then coalesce(published_at, now()) end
                   where id = %s""",
                (brief.language, brief.level, story.title, doc.status, doc.tags, generation, doc.status, story_id),
            )

        cur.execute("delete from story_targets where story_id = %s", (story_id,))
        for lexeme_id in lexeme_ids.values():
            cur.execute("insert into story_targets (story_id, lexeme_id) values (%s, %s)", (story_id, lexeme_id))

        cur.execute("select key, id, text, image_prompt, glossary from scenes where story_id = %s", (story_id,))
        old_scenes = {r[0]: r[1:] for r in cur.fetchall()}
        for position, scene in enumerate(story.scenes, 1):
            glossary = _glossary_rows(cur, brief.language, scene)
            if scene.key in old_scenes:
                scene_id, text, prompt, old_glossary = old_scenes.pop(scene.key)
                if (text, prompt, old_glossary) != (scene.text, scene.image_prompt, glossary):
                    changes.append(f"scene {scene.key}")
                cur.execute(
                    "update scenes set position = %s, text = %s, image_prompt = %s, glossary = %s where id = %s",
                    (position, scene.text, scene.image_prompt, Jsonb(glossary), scene_id),
                )
            else:
                cur.execute(
                    """insert into scenes (story_id, key, position, text, image_prompt, glossary)
                       values (%s, %s, %s, %s, %s, %s) returning id""",
                    (story_id, scene.key, position, scene.text, scene.image_prompt, Jsonb(glossary)),
                )
                scene_id = cur.fetchone()[0]
                changes.append(f"new scene {scene.key}")
            changes += _sync_questions(cur, scene_id, scene, lexeme_ids)
        for key, (scene_id, *_) in old_scenes.items():
            cur.execute("select count(*) from answers a join questions q on q.id = a.question_id where q.scene_id = %s",
                        (scene_id,))
            if cur.fetchone()[0]:
                raise SystemExit(f"{doc.slug}: scene {key} is gone from story.yaml, but learners answered its questions. "
                                 f"Put it back, or keep it and change its text instead.")
            cur.execute("delete from scenes where id = %s", (scene_id,))
            changes.append(f"removed scene {key}")

        _save_core_words(cur, story_id, brief, story)
        for base, localization in doc.localizations.items():
            _save_localization(cur, story_id, brief, story, base, localization)
        if dry_run:
            conn.rollback()
    return changes


def stories_not_in(slugs: set[str]) -> list[str]:
    """Stories in the database without a folder in content/ (removed or renamed by hand)."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute("select slug from stories order by slug")
        return [r[0] for r in cur.fetchall() if r[0] not in slugs]


def _sync_questions(cur, scene_id, scene, lexeme_ids: dict) -> list[str]:
    changes = []
    cur.execute("select key, id, kind, prompt, options, answer, lexeme_id, retired from questions where scene_id = %s",
                (scene_id,))
    old = {r[0]: r[1:] for r in cur.fetchall()}
    for position, q in enumerate(scene.questions, 1):
        values = (q.kind, q.prompt, q.options, q.answer, lexeme_ids.get(q.target))
        if q.key in old:
            question_id, *before, retired = old.pop(q.key)
            if tuple(before) != values or retired:
                changes.append(f"question {q.key}")
            cur.execute(
                """update questions set position = %s, kind = %s, prompt = %s, options = %s, answer = %s,
                     lexeme_id = %s, retired = false where id = %s""",
                (position, q.kind, q.prompt, Jsonb(q.options), Jsonb(q.answer), lexeme_ids.get(q.target), question_id),
            )
        else:
            cur.execute(
                """insert into questions (scene_id, key, position, kind, prompt, options, answer, lexeme_id)
                   values (%s, %s, %s, %s, %s, %s, %s, %s)""",
                (scene_id, q.key, position, q.kind, q.prompt, Jsonb(q.options), Jsonb(q.answer),
                 lexeme_ids.get(q.target)),
            )
            changes.append(f"new question {q.key}")
    # Removed from the file: delete, unless learners answered it; then hide it and keep their history.
    for n, (key, (question_id, *_, retired)) in enumerate(sorted(old.items()), 1):
        cur.execute("select exists(select 1 from answers where question_id = %s)", (question_id,))
        if cur.fetchone()[0]:
            cur.execute("update questions set retired = true, position = %s where id = %s",
                        (len(scene.questions) + n, question_id))
            if not retired:
                changes.append(f"retired question {key} (answered before, so kept hidden)")
        else:
            cur.execute("delete from questions where id = %s", (question_id,))
            changes.append(f"removed question {key}")
    return changes


def _save_core_words(cur, story_id, brief: Brief, story: Story) -> None:
    # Core words are glossary words, so their lexemes exist once the scenes are in.
    cur.execute("delete from story_words where story_id = %s", (story_id,))
    for position, word in enumerate(story.core_words, 1):
        cur.execute(
            """insert into story_words (story_id, lexeme_id, position)
               select %s, id, %s from lexemes where language_code = %s and text = %s""",
            (story_id, position, brief.language, word.lemma),
        )


def core_word_plan(slug: str) -> list[tuple[str, str, str | None]]:
    """The core words of a story in order: (lexeme id, lemma, fingerprint of its picture or None)."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """select l.id, l.text, a.fingerprint from story_words w join lexemes l on l.id = w.lexeme_id
               left join assets a on a.id = l.image_asset_id
               where w.story_id = %s order by w.position""",
            (_story_id(cur, slug),),
        )
        return [(str(r[0]), r[1], r[2]) for r in cur.fetchall()]


def _save_localization(cur, story_id, brief: Brief, story: Story, base: str, loc: Localization) -> None:
    cur.execute(
        """insert into story_localizations (story_id, base_language, summary) values (%s, %s, %s)
           on conflict (story_id, base_language) do update set summary = excluded.summary""",
        (story_id, base, loc.summary),
    )
    for scene, scene_loc in zip(story.scenes, loc.scenes):
        cur.execute(
            """insert into scene_localizations (scene_id, base_language, translation, glosses)
               select id, %s, %s, %s from scenes where story_id = %s and key = %s
               on conflict (scene_id, base_language) do update
                 set translation = excluded.translation, glosses = excluded.glosses""",
            (base, scene_loc.translation, Jsonb(scene_loc.glosses), story_id, scene.key),
        )
        # The first meaning a word gets is its general meaning on the review screen.
        for entry in scene.glossary:
            if gloss := scene_loc.glosses.get(entry.word):
                cur.execute(
                    """insert into lexeme_glosses (lexeme_id, base_language, gloss)
                       select id, %s, %s from lexemes where language_code = %s and text = %s
                       on conflict do nothing""",
                    (base, gloss, brief.language, entry.lemma),
                )
    for text, meaning in loc.targets.items():
        cur.execute(
            """insert into lexeme_glosses (lexeme_id, base_language, gloss, note)
               select id, %s, %s, %s from lexemes where language_code = %s and text = %s
               on conflict (lexeme_id, base_language) do update set gloss = excluded.gloss, note = excluded.note""",
            (base, meaning.gloss, meaning.note, brief.language, text),
        )
    # A core word's general meaning beats the meaning it happened to have in its first sentence.
    for lemma, gloss in loc.words.items():
        cur.execute(
            """insert into lexeme_glosses (lexeme_id, base_language, gloss)
               select id, %s, %s from lexemes where language_code = %s and text = %s
               on conflict (lexeme_id, base_language) do update set gloss = excluded.gloss""",
            (base, gloss, brief.language, lemma),
        )
    for concept, description in loc.gestures.items():
        if description:
            # Like the gesture itself, its explanation stays as it was first written.
            cur.execute(
                """insert into gesture_localizations (gesture_id, base_language, description)
                   select g.id, %s, %s from gestures g join concepts c on c.id = g.concept_id where c.key = %s
                   on conflict do nothing""",
                (base, description, concept),
            )


def pair_bases(target: str, statuses: tuple[str, ...] = ("beta", "live")) -> list[str]:
    """The base languages that learn this target language, in pairs with one of these statuses."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            "select base_language from language_pairs where target_language = %s and status = any(%s) order by 1",
            (target, list(statuses)),
        )
        return [r[0] for r in cur.fetchall()]


def pair_targets(base: str) -> list[str]:
    """The target languages this base language is paired with, whatever the pair's status."""
    with connect() as conn, conn.cursor() as cur:
        cur.execute("select target_language from language_pairs where base_language = %s order by 1", (base,))
        return [r[0] for r in cur.fetchall()]


def _glossary_rows(cur, language: str, scene: Scene) -> list[dict]:
    """Every glossary lemma becomes a lexeme, so a tapped word can enter the learner's review queue."""
    rows = []
    for e in scene.glossary:
        cur.execute(
            """insert into lexemes (language_code, kind, text, cefr_level)
               values (%s, 'word', %s, %s)
               on conflict (language_code, text) do update set text = excluded.text
               returning id""",
            (language, e.lemma, e.level),
        )
        rows.append({"word": e.word, "lemma": e.lemma, "lexeme_id": str(cur.fetchone()[0])})
    return rows


def _story_id(cur, slug: str) -> str:
    cur.execute("select id from stories where slug = %s", (slug,))
    row = cur.fetchone()
    if not row:
        raise SystemExit(f"No story with slug '{slug}' in the database.")
    return row[0]


def media_plan(slug: str) -> list[dict]:
    """Per scene (and its visible questions): its key, and the fingerprints of the image and audio it has now."""
    with connect() as conn, conn.cursor() as cur:
        story_id = _story_id(cur, slug)
        cur.execute(
            """select sc.id, sc.key, img.fingerprint, img.storage_path, aud.fingerprint
               from scenes sc left join assets img on img.id = sc.image_asset_id
               left join assets aud on aud.id = sc.audio_asset_id
               where sc.story_id = %s order by sc.position""",
            (story_id,),
        )
        scenes = [
            {"id": r[0], "key": r[1], "image": r[2], "image_path": r[3], "audio": r[4], "questions": []}
            for r in cur.fetchall()
        ]
        for scene in scenes:
            cur.execute(
                """select q.id, q.key, a.fingerprint from questions q left join assets a on a.id = q.audio_asset_id
                   where q.scene_id = %s and not q.retired order by q.position""",
                (scene["id"],),
            )
            scene["questions"] = [{"id": r[0], "key": r[1], "audio": r[2]} for r in cur.fetchall()]
        return scenes


def words_plan(slug: str) -> list[tuple[str, str, str | None]]:
    """Every word of a story that can be heard alone (targets and glossary words): (id, text, audio fingerprint)."""
    with connect() as conn, conn.cursor() as cur:
        story_id = _story_id(cur, slug)
        cur.execute(
            """select l.id, l.text, a.fingerprint from lexemes l left join assets a on a.id = l.audio_asset_id
               where l.id in (select lexeme_id from story_targets where story_id = %s)
                  or l.id::text in (select jsonb_array_elements(glossary)->>'lexeme_id' from scenes where story_id = %s)
               order by l.text""",
            (story_id, story_id),
        )
        return [(str(r[0]), r[1], r[2]) for r in cur.fetchall()]


def save_asset(kind: str, path: str, mime_type: str, provider: str, model: str, marks: list | None = None,
               fingerprint: str | None = None) -> str:
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """insert into assets (kind, storage_path, mime_type, provider, model, marks, fingerprint)
               values (%s, %s, %s, %s, %s, %s, %s)
               on conflict (storage_path) do update
                 set mime_type = excluded.mime_type, provider = excluded.provider, model = excluded.model,
                     marks = excluded.marks, fingerprint = excluded.fingerprint, created_at = now()
               returning id""",
            (kind, path, mime_type, provider, model, Jsonb(marks) if marks else None, fingerprint),
        )
        return cur.fetchone()[0]


def link_asset(table: str, column: str, row_id: str, asset_id: str) -> None:
    assert (table, column) in {
        ("scenes", "image_asset_id"), ("scenes", "audio_asset_id"),
        ("questions", "audio_asset_id"), ("lexemes", "audio_asset_id"), ("lexemes", "image_asset_id"),
    }
    with connect() as conn, conn.cursor() as cur:
        cur.execute(f"update {table} set {column} = %s where id = %s", (asset_id, row_id))


def clear_media(slug: str, only: str | None = None) -> int:
    """Unlink and forget the images and/or audio of a story (files in storage are overwritten on the next run)."""
    with connect() as conn, conn.cursor() as cur:
        story_id = _story_id(cur, slug)
        if only in (None, "images"):
            cur.execute("update scenes set image_asset_id = null where story_id = %s", (story_id,))
        if only in (None, "audio"):
            cur.execute("update scenes set audio_asset_id = null where story_id = %s", (story_id,))
            cur.execute(
                "update questions set audio_asset_id = null where scene_id in (select id from scenes where story_id = %s)",
                (story_id,),
            )
        kinds = ["image", "audio"] if only is None else [{"images": "image", "audio": "audio"}[only]]
        cur.execute(
            "delete from assets where storage_path like %s and kind = any(%s::asset_kind[])",
            (f"stories/{slug}/%", kinds),
        )
        return cur.rowcount


def list_stories() -> list[tuple]:
    with connect() as conn, conn.cursor() as cur:
        cur.execute(
            """select slug, status, cefr_level, title,
                      (select count(*) from scenes s where s.story_id = stories.id)
               from stories order by slug"""
        )
        return cur.fetchall()


def base_gaps(base: str) -> list[str]:
    """What the app would miss for learners with this base language, read from the database itself."""
    problems = []
    with connect() as conn, conn.cursor() as cur:
        cur.execute("select is_base from languages where code = %s", (base,))
        row = cur.fetchone()
        if not row:
            return [f"no row in languages for '{base}'"]
        if not row[0]:
            problems.append(f"languages.is_base is false for '{base}'")
        cur.execute("select target_language, status from language_pairs where base_language = %s", (base,))
        pairs = cur.fetchall()
        if not pairs:
            problems.append(f"no language_pairs with base '{base}'")
        # Every check below is per story: (story title, what is missing).
        checks = {
            "no story layer (summary)": """
                select s.title from stories s where s.id = any(%(ids)s) and not exists
                  (select 1 from story_localizations l where l.story_id = s.id and l.base_language = %(base)s)""",
            "scenes without translation": """
                select s.title || ' #' || sc.position from scenes sc join stories s on s.id = sc.story_id
                where s.id = any(%(ids)s) and not exists
                  (select 1 from scene_localizations l where l.scene_id = sc.id and l.base_language = %(base)s
                   and l.translation <> '')""",
            "target structures without meaning": """
                select s.title || ': ' || x.text from story_targets t join stories s on s.id = t.story_id
                join lexemes x on x.id = t.lexeme_id where s.id = any(%(ids)s) and not exists
                  (select 1 from lexeme_glosses g where g.lexeme_id = x.id and g.base_language = %(base)s)""",
            "gestures without explanation": """
                select s.title || ': ' || x.text from story_targets t join stories s on s.id = t.story_id
                join lexemes x on x.id = t.lexeme_id join gestures ge on ge.concept_id = x.concept_id
                where s.id = any(%(ids)s) and not exists
                  (select 1 from gesture_localizations l where l.gesture_id = ge.id and l.base_language = %(base)s)""",
            "core words without meaning": """
                select s.title || ': ' || x.text from story_words w join stories s on s.id = w.story_id
                join lexemes x on x.id = w.lexeme_id where s.id = any(%(ids)s) and not exists
                  (select 1 from lexeme_glosses g where g.lexeme_id = x.id and g.base_language = %(base)s)""",
            "glossary words without meaning (review cards)": """
                select distinct s.title || ': ' || (e->>'lemma') from scenes sc join stories s on s.id = sc.story_id,
                jsonb_array_elements(sc.glossary) e where s.id = any(%(ids)s) and not exists
                  (select 1 from lexeme_glosses g where g.lexeme_id = (e->>'lexeme_id')::uuid
                   and g.base_language = %(base)s)""",
        }
        cur.execute(
            "select array_agg(id) from stories where status = 'published' and language_code = any(%s)",
            ([t for t, _ in pairs],),
        )
        ids = cur.fetchone()[0] or []
        for label, sql in checks.items():
            cur.execute(sql, {"ids": ids, "base": base})
            rows = [r[0] for r in cur.fetchall()]
            if rows:
                problems.append(f"{label}: {len(rows)} -> " + ", ".join(rows[:5]) + (" …" if len(rows) > 5 else ""))
    return problems
