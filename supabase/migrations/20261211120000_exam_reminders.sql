-- Exam reminders by e-mail (docs/herinneringen.md). Someone who tried the exam training can give their exam date and
-- an e-mail address; until that date they get a short mail with what to practise today. Separate from the account:
-- an anonymous learner can sign up without saving an account, and stopping the mails changes nothing else.
--
-- Double opt-in: a sign-up first gets one mail with a confirmation link; only after that click do reminders go out
-- (German practice for e-mail marketing: the owner can show that the address's owner asked for it, and when).
create table exam_reminders (
  id uuid primary key default gen_random_uuid(),
  -- The secret in the confirm and stop links: whoever has the mail may confirm or stop, nobody else.
  token uuid not null unique default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  edition text not null references editions(slug),
  exam text not null check (char_length(exam) <= 50),
  exam_date date not null,
  email text not null check (char_length(email) <= 254 and email like '%@%'),
  -- When they ticked the box (the consent) and when they clicked the link in the first mail.
  consent_at timestamptz not null default now(),
  confirmed_at timestamptz,
  stopped_at timestamptz,
  -- The last day a reminder went out and how many in all: at most one a day, and the funnel can count them.
  last_sent_on date,
  sent integer not null default 0,
  created_at timestamptz not null default now(),
  -- One sign-up per learner and exam: signing up again changes the date or address of the same row.
  unique (user_id, edition, exam)
);
-- Only the server touches this table (service role): the token must never be readable from a browser.
alter table exam_reminders enable row level security;
