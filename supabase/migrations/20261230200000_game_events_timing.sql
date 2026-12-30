-- Loading of a browser game (docs/spel-alba.md, Vida en Alba v29): the steps ready, intent and load_error carry how
-- long the page had been open (elapsed_ms, from the browser's navigation start) and whether the main pointer is coarse
-- (touch, a rough sign of a phone). Other steps and older rows leave both empty.
alter table game_events
  add column elapsed_ms integer check (elapsed_ms >= 0),
  add column touch boolean;
