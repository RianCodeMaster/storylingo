-- What players think of a browser game (docs/spel-alba.md): the end screen asks one question (three faces) and,
-- if they like, "what could be better?". No account, no e-mail, no user id: only the answer, the game and part, the
-- language and level they played in. Written by /api/game-feedback with the server key, read on the owner's page.
create table game_feedback (
  id bigint generated always as identity primary key,
  game text not null check (game ~ '^[a-z0-9-]{1,30}$'),
  part smallint not null check (part between 1 and 99),
  lang text not null check (lang ~ '^[a-z]{2}$'),
  level text check (level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  rating smallint not null check (rating between 1 and 3), -- 3 😍, 2 🙂, 1 😕
  text text check (char_length(text) <= 1000),
  created_at timestamptz not null default now()
);
create index game_feedback_created on game_feedback (created_at desc);
-- Row Level Security on and no policy: nobody reads or writes this table with the public key.
alter table game_feedback enable row level security;
