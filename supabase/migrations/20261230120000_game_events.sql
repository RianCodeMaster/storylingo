-- How far players get in a browser game (docs/spel-alba.md): the game posts one signal per step (opened, play, ...).
-- No account, no e-mail, no cookie: `play` is a random code the game makes when the page opens and keeps only in
-- memory, so a reload is a new play. Written by /api/game-event with the server key, read by `storylingo.py gedrag`.
create table game_events (
  id bigint generated always as identity primary key,
  game text not null check (game ~ '^[a-z0-9-]{1,30}$'),
  part smallint not null check (part between 1 and 99),
  lang text not null check (lang ~ '^[a-z]{2}$'),
  level text check (level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  play text not null check (play ~ '^[a-z0-9]{8,32}$'),
  step text not null check (step ~ '^[a-z0-9-]{1,30}$'),
  source text check (source ~ '^[a-z0-9_-]{1,40}$'), -- utm_source of the game's address, if any
  created_at timestamptz not null default now(),
  unique (play, step) -- a step counts once per play
);
create index game_events_created on game_events (created_at desc);
-- Row Level Security on and no policy: nobody reads or writes this table with the public key.
alter table game_events enable row level security;
