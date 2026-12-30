"""
What learners do in the app: the last day(s) next to the week before, so a change stands out (docs/campagnes.md).

Reads only (the connection refuses to write) and shows no e-mail addresses. Left out: the owner's own accounts (the
mailbox of the account with `owner: true`, with or without a +tag, and whatever GEDRAG_SKIP in the env file names,
comma separated) and visits with a campaign that starts with `test-`.
"""
import os

import db

SKIP = """
  with mailbox as (
    select split_part(split_part(lower(email), '@', 1), '+', 1) || '@' || split_part(lower(email), '@', 2) as m
    from auth.users where raw_app_meta_data->>'owner' = 'true'
    union select lower(trim(x)) from unnest(string_to_array(%(skip)s, ',')) x where trim(x) <> ''
  )
  select id as user_id from learners
  where split_part(split_part(lower(email), '@', 1), '+', 1) || '@' || split_part(lower(email), '@', 2)
        in (select m from mailbox)
  union select user_id from visits where campaign like 'test-%%'
"""

# label -> (table, the moment it counts, extra condition). Each counts learners, not clicks.
STEPS = {
    "kwam voor het eerst": ("visits", "visited_at", "true"),
    "begon een verhaal": ("sessions", "started_at", "true"),
    "maakte een verhaal af": ("sessions", "completed_at", "true"),
    "opende een examenonderdeel": ("exam_starts", "started_at", "part not like '%%:%%' and part <> 'offer' and part <> 'reminders'"),
    "oefende een examen tot het eind": ("exam_starts", "started_at", "part like '%%:practised' or part like '%%:spoke'"),
    "herhaalde woorden": ("reviews", "created_at", "true"),
    "zag de prijs": ("visits", "product_seen_at", "true"),
    "ging naar betalen": ("visits", "checkout_at", "true"),
    "betaalde": ("payments", "paid_at", "not refunded"),
    "maakte een account": ("learners", "account_since", "true"),
}


# A browser game's steps (table game_events, /api/game-event), in the order a player meets them. Each counts plays.
GAME_STEPS = {
    "open": "opende het spel",
    "ready": "spel klaar met laden",
    "intent": "tikte op Start of niveau",
    "play": "begon te spelen",
    "talk": "eerste gesprek",
    "answer": "eerste antwoord gegeven",
    "done": "deel uitgespeeld",
    "plus": "klikte op Plus",
    "load_error": "laden mislukt",
}


def game_funnel(cur, days: int) -> None:
    """How far plays got in the game(s), the last day(s) next to the week before, then per source over 7 days."""
    print("\nSpel (spelbeurten; een herlaadde pagina is een nieuwe beurt):")
    cur.execute(
        """select game, step,
                  count(*) filter (where created_at > now() - make_interval(days => %(d)s)),
                  count(*) filter (where created_at <= now() - make_interval(days => %(d)s)) * %(d)s / 7.0
           from game_events where created_at > now() - make_interval(days => %(d)s + 7)
           group by 1, 2""",
        {"d": days},
    )
    counts: dict[str, dict[str, tuple[int, float]]] = {}
    for game, step, now, before in cur.fetchall():
        counts.setdefault(game, {})[step] = (now, float(before))
    if not counts:
        print("  nog geen spelbeurten")
        return
    for game, steps in sorted(counts.items()):
        print(f"  {game}")
        for step, label in GAME_STEPS.items():
            now, before = steps.get(step, (0, 0.0))
            print(f"    {label:32} {now:>5}   eerder {before:>6.1f}")
    # Per page load (play): its source and device come from the steps that carry them; the steps in GAME_STEPS order.
    cur.execute(
        """with plays as (
             select game, play, max(source) as source, bool_or(touch) as touch,
                    array_agg(step) as steps, min(elapsed_ms) filter (where step = 'ready') as ready_ms
             from game_events where created_at > now() - interval '7 days' group by 1, 2)
           select game, coalesce(source, '-'),
                  case when touch then 'mobiel' when not touch then 'muis' else '?' end,
                  """ + ", ".join(f"count(*) filter (where '{s}' = any(steps))" for s in GAME_STEPS) + """
           from plays group by 1, 2, 3 order by 1, 4 desc"""
    )
    print("  per bron en apparaat, laatste 7 dagen (open, klaar, tik, speelt, gesprek, antwoord, uit, Plus, fout):")
    for game, source, device, *n in cur.fetchall():
        print(f"    {game:8} {source:12} {device:6} " + " ".join(f"{x:>4}" for x in n))
    cur.execute(
        """select game, count(*), percentile_cont(0.5) within group (order by elapsed_ms),
                  percentile_cont(0.9) within group (order by elapsed_ms)
           from game_events where step = 'ready' and elapsed_ms is not null and created_at > now() - interval '7 days'
           group by 1"""
    )
    for game, n, median, p90 in cur.fetchall():
        print(f"  laadtijd {game} (tot eerste beeld, {n} metingen): mediaan {median / 1000:.1f} s, "
              f"traagste 10% boven {p90 / 1000:.1f} s")


def show(days: int) -> None:
    with db.connect() as conn, conn.cursor() as cur:
        cur.execute("set transaction read only")
        cur.execute(SKIP, {"skip": os.environ.get("GEDRAG_SKIP", "")})
        own = [row[0] for row in cur.fetchall()]
        print(f"Laatste {days} dag(en), naast het gemiddelde per {days} dag(en) in de 7 dagen ervoor.")
        print(f"Niet meegeteld: {len(own)} eigen of testgebruikers.\n")

        for label, (table, moment, where) in STEPS.items():
            who = "id" if table == "learners" else "user_id"
            cur.execute(
                f"""select count(distinct {who}) filter (where {moment} > now() - make_interval(days => %(d)s)),
                           count(distinct ({who}, {moment}::date))
                             filter (where {moment} <= now() - make_interval(days => %(d)s)) * %(d)s / 7.0
                    from {table}
                    where ({where}) and {moment} > now() - make_interval(days => %(d)s + 7)
                      and {who} <> all(%(own)s)""",
                {"d": days, "own": own},
            )
            now, before = cur.fetchone()
            print(f"  {label:34} {now:>5}   eerder {float(before):>6.1f}")

        cur.execute(
            """with seen as (
                 select user_id, started_at as at from sessions union all select user_id, started_at from exam_starts
                 union all select user_id, created_at from reviews)
               select count(*) from (
                 select user_id from seen where user_id <> all(%(own)s) group by 1
                 having max(at) > now() - make_interval(days => %(d)s)
                    and min(at) < max(at) - interval '20 hours') x""",
            {"d": days, "own": own},
        )
        print(f"  {'kwam terug na een eerdere dag':34} {cur.fetchone()[0]:>5}")

        game_funnel(cur, days)

        print("\nVerhalen, laatste 7 dagen (leerlingen: begonnen, afgemaakt):")
        cur.execute(
            """select x.edition, s.slug, s.cefr_level, count(distinct x.user_id),
                      count(distinct x.user_id) filter (where x.completed_at is not null)
               from sessions x join stories s on s.id = x.story_id
               where x.started_at > now() - interval '7 days' and x.user_id <> all(%(own)s)
               group by 1, 2, 3 order by 4 desc, 5 desc limit 15""",
            {"own": own},
        )
        for edition, slug, level, began, done in cur.fetchall():
            print(f"  {edition:10} {level:3} {slug:34} {began:>4} {done:>4}")

        print("\nWie naar betalen ging, laatste 7 dagen (zonder naam):")
        cur.execute(
            """select v.user_id, v.edition, coalesce(v.campaign, '-'), v.visited_at, v.checkout_at, l.device_language,
                      exists (select 1 from payments p where p.user_id = v.user_id and not p.refunded)
               from visits v join learners l on l.id = v.user_id
               where v.checkout_at > now() - interval '7 days' and v.user_id <> all(%(own)s)
               order by v.checkout_at desc""",
            {"own": own},
        )
        rows = cur.fetchall()
        for user, edition, campaign, came, pay, device, paid in rows:
            print(f"  {str(user)[:8]} {edition} via {campaign}, apparaat {device or '?'}, kwam {came:%d-%m %H:%M} UTC, "
                  f"naar betalen {pay:%d-%m %H:%M} UTC: {'betaald' if paid else 'niet betaald'}")
        if not rows:
            print("  niemand")
        conn.rollback()
