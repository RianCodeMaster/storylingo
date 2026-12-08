-- Exam practice in the funnel (docs/campagnes.md). The exam training keeps a learner's work in their own browser
-- (lib/exam.ts), so the funnel never saw it: someone who came through a DTZ ad and practised for an hour counted as
-- "came, did not start". Now opening a part of an exam (or one of its items) leaves one row per learner, edition,
-- exam and part: the first time only, nothing of what they wrote.
create table exam_starts (
  user_id uuid not null references profiles(id) on delete cascade,
  edition text not null references editions(slug),
  exam text not null check (char_length(exam) <= 50),
  part text not null check (char_length(part) <= 50),
  started_at timestamptz not null default now(),
  primary key (user_id, edition, exam, part)
);
alter table exam_starts enable row level security;
create policy "own exam starts" on exam_starts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- The funnel as before, plus one column at the end: how many of these visitors opened any part of an exam.
create or replace view funnel with (security_invoker = true) as
with people as (
  select v.edition, coalesce(v.track, '') as track, coalesce(v.campaign, '') as campaign, v.user_id, v.visited_at,
         v.product_seen_at, v.checkout_at
  from visits v
),
played as (
  select s.user_id, s.edition,
         count(*) filter (where s.completed_at is not null) as finished,
         max(s.started_at) as last_played
  from sessions s
  group by s.user_id, s.edition
)
select p.edition, p.track, p.campaign,
       count(*) as visitors,
       count(e.user_id) as started,
       count(*) filter (where pl.finished > 0) as finished_a_story,
       count(*) filter (where pl.last_played >= p.visited_at + interval '7 days') as back_after_a_week,
       count(*) filter (where exists (select 1 from waitlist w where w.user_id = p.user_id and w.edition = p.edition))
         as waitlist,
       count(p.product_seen_at) as saw_product,
       count(p.checkout_at) as went_to_pay,
       -- Paid through Stripe in this edition (a gift or code is not a sale); still counted after cancelling.
       count(*) filter (where exists (select 1 from purchases pu where pu.user_id = p.user_id
                                      and pu.edition = p.edition and pu.source = 'stripe')) as paid,
       count(*) filter (where exists (select 1 from exam_starts x where x.user_id = p.user_id
                                      and x.edition = p.edition)) as practised_exam
from people p
left join enrollments e on e.user_id = p.user_id and e.edition = p.edition
left join played pl on pl.user_id = p.user_id and pl.edition = p.edition
group by p.edition, p.track, p.campaign;
revoke all on funnel from anon, authenticated;
