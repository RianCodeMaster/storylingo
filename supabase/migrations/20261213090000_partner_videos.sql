-- Video lessons of a partner (docs/partners.md): a teacher adds YouTube videos in their overview and gets a page of
-- their own, /<edition>/teacher/<code>, in the language of their students. The videos stay on YouTube; we only keep
-- the id and a title. Anyone can sign up as a partner, so a page is public only after the owner looked at it once
-- (storylingo.py partner-videos-approve). Reading and writing goes through the functions below, like all of partners.

alter table partners
  add column intro text check (char_length(intro) <= 600), -- what the teacher says about themselves on their page
  add column videos_approved_at timestamptz;

create table partner_videos (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners(id) on delete cascade,
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (char_length(title) between 2 and 120),
  added_at timestamptz not null default clock_timestamp(), -- lessons are shown in the order they were added
  unique (partner_id, youtube_id)
);
alter table partner_videos enable row level security;

-- The partner's own videos, also before their page is public.
create function partner_videos_list() returns table (id uuid, youtube_id text, title text)
  language sql stable security definer set search_path = public as $$
  select v.id, v.youtube_id, v.title from partner_videos v
   where v.partner_id = my_partner_id() order by v.added_at
$$;

-- Add a lesson; the same video again only changes its title. 100 is far more than a page can use.
create function partner_add_video(p_youtube_id text, p_title text) returns void
  language plpgsql security definer set search_path = public as $$
declare v_partner uuid := my_partner_id();
begin
  if v_partner is null then raise exception 'not a partner' using errcode = '28000'; end if;
  if (select count(*) from partner_videos where partner_id = v_partner) >= 100 then
    raise exception 'too many videos' using errcode = '54000';
  end if;
  insert into partner_videos (partner_id, youtube_id, title) values (v_partner, p_youtube_id, trim(p_title))
  on conflict (partner_id, youtube_id) do update set title = excluded.title;
end $$;

create function partner_remove_video(p_id uuid) returns void
  language sql security definer set search_path = public as $$
  delete from partner_videos where id = p_id and partner_id = my_partner_id()
$$;

create function partner_set_intro(p_intro text) returns void
  language sql security definer set search_path = public as $$
  update partners set intro = nullif(trim(p_intro), '') where user_id = auth.uid()
$$;

-- The public page: name, intro and lessons. Null when there is no page: unknown, not looked at yet, or no videos.
create function partner_page(p_code text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
           'code', p.code, 'name', p.name, 'intro', p.intro, 'edition', p.edition,
           'videos', jsonb_agg(jsonb_build_object('id', v.youtube_id, 'title', v.title) order by v.added_at))
  from partners p join partner_videos v on v.partner_id = p.id
  where p.code = lower(p_code) and p.videos_approved_at is not null
  group by p.id
$$;

-- Where a partner link goes (web/proxy.ts): the partner's edition, and their own page there if they have one.
create function partner_goal(p_code text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select jsonb_strip_nulls(jsonb_build_object(
           'edition', p.edition,
           'page', case when p.videos_approved_at is not null
                         and exists (select 1 from partner_videos v where v.partner_id = p.id)
                        then 'teacher/' || p.code end))
  from partners p where p.code = lower(p_code)
$$;

revoke all on function partner_videos_list(), partner_add_video(text, text), partner_remove_video(uuid),
  partner_set_intro(text) from public, anon;
grant execute on function partner_videos_list(), partner_add_video(text, text), partner_remove_video(uuid),
  partner_set_intro(text) to authenticated;
grant execute on function partner_page(text), partner_goal(text) to anon, authenticated;
