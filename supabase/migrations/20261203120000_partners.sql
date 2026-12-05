-- Partners (docs/partners.md): teachers, schools and courses who send their students. A partner earns a share of
-- every payment a student of theirs makes, for as long as that student pays. Everything a partner does goes through
-- the functions below (security definer): a partner cannot write the tables directly, so nobody can make themselves
-- a student of a friend, change a share or read another partner's students.

-- The share of a payment (excluding VAT) that goes to the student's partner. One place: the views read it here.
create function partner_share() returns numeric language sql immutable as $$ select 0.30 $$;

create table partners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references profiles(id) on delete cascade,
  -- Their link is qissio.com/v/<code>; codes starting with p- are kept for partners (web/proxy.ts).
  code text not null unique check (code ~ '^p-[a-z0-9]([a-z0-9-]{0,26}[a-z0-9])?$'),
  name text not null check (char_length(name) between 2 and 80),
  -- The edition their students learn with: where their link goes.
  edition text not null references editions(slug),
  -- How they want to be paid (IBAN or PayPal address), filled in by the partner themselves.
  payout_method text check (payout_method in ('iban', 'paypal')),
  payout_details text check (char_length(payout_details) <= 200),
  payout_name text check (char_length(payout_name) <= 120),
  -- The owner saw this partner and pays them out (storylingo.py partner-approve): a link works at once, money only
  -- after this, so nobody signs up to get a discount on their own subscription.
  payouts_approved_at timestamptz,
  created_at timestamptz not null default now()
);
alter table partners enable row level security;

-- Who belongs to which partner. A learner belongs to one partner at most: the first.
-- - came through the partner's link: user_id, no email;
-- - added by the partner by e-mail: email, and user_id once someone saves their progress with that address.
create table partner_students (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  email text check (email = lower(email) and char_length(email) <= 254),
  added_at timestamptz not null default now(),
  joined_at timestamptz, -- when this learner became theirs: commission counts from here
  check (user_id is not null or email is not null)
);
create unique index partner_students_user on partner_students (user_id) where user_id is not null;
create unique index partner_students_email on partner_students (partner_id, email) where email is not null;
create index partner_students_partner on partner_students (partner_id);
alter table partner_students enable row level security;

-- Every payment that came in through Stripe: each renewal of a subscription is its own row (the webhook writes
-- them, docs/stripe.md). purchases says who has what; this says what was paid when.
create table payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  product text references products(slug),
  edition text references editions(slug),
  stripe_invoice text unique,
  stripe_session text unique,
  amount integer not null, -- what they paid, VAT included, in cents
  amount_excl_tax integer not null, -- without VAT (the same when Stripe Tax is off)
  currency text not null,
  paid_at timestamptz not null,
  refunded boolean not null default false, -- set by hand for now (storylingo.py payment-refunded)
  check (stripe_invoice is not null or stripe_session is not null)
);
create index payments_user on payments (user_id);
alter table payments enable row level security;

-- What the owner paid out to a partner, per month of earnings.
create table partner_payouts (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners(id) on delete cascade,
  month date not null, -- the first of the month the earnings were made in
  amount integer not null,
  currency text not null default 'eur',
  paid_at timestamptz not null default now(),
  note text,
  unique (partner_id, month, currency)
);
alter table partner_payouts enable row level security;

-- Per payment of a partner's student: the partner's part. Only payments after the learner became theirs, never
-- refunded ones. Payable 30 days after the payment (time for a refund).
create view partner_earnings with (security_invoker = true) as
select s.partner_id, p.id as payment_id, p.paid_at, p.amount, p.amount_excl_tax, p.currency,
       round(p.amount_excl_tax * partner_share())::integer as share,
       p.paid_at <= now() - interval '30 days' as payable
from partner_students s
join payments p on p.user_id = s.user_id and p.paid_at >= s.joined_at and not p.refunded
where s.user_id is not null;
revoke all on partner_earnings from anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Becoming someone's student. Never the partner themselves.

create function link_partner_student(p_user uuid, p_partner uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from partners where id = p_partner and user_id = p_user) then return; end if;
  insert into partner_students (partner_id, user_id, joined_at) values (p_partner, p_user, now())
  on conflict (user_id) where user_id is not null do nothing;
end $$;
revoke all on function link_partner_student(uuid, uuid) from public, anon, authenticated;

-- 1. Through the partner's link: the visit carries the code as its campaign (lib/attribution.ts).
create function visits_partner() returns trigger
  language plpgsql security definer set search_path = public as $$
declare v_partner uuid;
begin
  if new.campaign like 'p-%' then
    select id into v_partner from partners where code = new.campaign;
    if v_partner is not null then perform link_partner_student(new.user_id, v_partner); end if;
  end if;
  return new;
end $$;
create trigger visits_partner after insert or update of campaign on visits
  for each row execute function visits_partner();

-- 2. Added by e-mail: as soon as an account has that address (after the learner confirmed it with the code).
create function match_partner_email(p_user uuid, p_email text) returns void
  language plpgsql security definer set search_path = public as $$
declare v_row partner_students;
begin
  if p_email is null or exists (select 1 from partner_students where user_id = p_user) then return; end if;
  select * into v_row from partner_students
   where email = lower(p_email) and user_id is null
     and not exists (select 1 from partners pa where pa.id = partner_id and pa.user_id = p_user)
   order by added_at limit 1;
  if v_row.id is null then return; end if;
  update partner_students set user_id = p_user, joined_at = now() where id = v_row.id;
end $$;
revoke all on function match_partner_email(uuid, text) from public, anon, authenticated;

create function users_partner_email() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if new.email is not null and (tg_op = 'INSERT' or new.email is distinct from old.email)
     and exists (select 1 from profiles where id = new.id) then
    perform match_partner_email(new.id, new.email);
  end if;
  return new;
end $$;
create trigger users_partner_email after insert or update of email on auth.users
  for each row execute function users_partner_email();

-- ---------------------------------------------------------------------------------------------------------------
-- What a partner can do (the dashboard, components/PartnerDashboard.tsx). All about the partner who is signed in.

create function my_partner_id() returns uuid
  language sql stable security definer set search_path = public as $$
  select id from partners where user_id = auth.uid()
$$;

-- Sign up: only with an account that has an e-mail address (not an anonymous one).
create function become_partner(p_name text, p_code text, p_edition text) returns partners
  language plpgsql security definer set search_path = public as $$
declare v_row partners; v_code text := lower(trim(p_code));
begin
  if auth.uid() is null or exists (select 1 from auth.users where id = auth.uid() and (is_anonymous or email is null)) then
    raise exception 'needs an account with an e-mail address' using errcode = '28000';
  end if;
  select * into v_row from partners where user_id = auth.uid();
  if v_row.id is not null then return v_row; end if;
  if v_code !~ '^p-' then v_code := 'p-' || v_code; end if;
  if exists (select 1 from partners where code = v_code) then
    raise exception 'code taken' using errcode = '23505';
  end if;
  insert into profiles (id) values (auth.uid()) on conflict do nothing;
  insert into partners (user_id, code, name, edition) values (auth.uid(), v_code, trim(p_name), p_edition)
  returning * into v_row;
  return v_row;
end $$;

create function partner_update(p_name text, p_payout_method text, p_payout_details text, p_payout_name text)
  returns partners
  language plpgsql security definer set search_path = public as $$
declare v_row partners;
begin
  update partners set name = coalesce(nullif(trim(p_name), ''), name),
                      payout_method = nullif(p_payout_method, ''),
                      payout_details = nullif(trim(p_payout_details), ''),
                      payout_name = nullif(trim(p_payout_name), '')
   where user_id = auth.uid() returning * into v_row;
  return v_row;
end $$;

-- Add students by e-mail (one or many). Someone who already belongs to a partner stays theirs.
create function partner_add_students(p_emails text[]) returns integer
  language plpgsql security definer set search_path = public as $$
declare v_partner uuid := my_partner_id(); v_email text; v_user uuid; v_added integer := 0;
begin
  if v_partner is null then raise exception 'not a partner' using errcode = '28000'; end if;
  foreach v_email in array p_emails loop
    v_email := lower(trim(v_email));
    continue when v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254;
    insert into partner_students (partner_id, email) values (v_partner, v_email)
    on conflict (partner_id, email) where email is not null do nothing;
    if found then v_added := v_added + 1; end if;
    -- Already has an account with that address: theirs now, if nobody else's.
    select id into v_user from auth.users where lower(email) = v_email and not is_anonymous;
    if v_user is not null then perform match_partner_email(v_user, v_email); end if;
  end loop;
  return v_added;
end $$;

-- Take back an address that never joined (a typo).
create function partner_remove_student(p_email text) returns void
  language sql security definer set search_path = public as $$
  delete from partner_students
   where partner_id = my_partner_id() and email = lower(trim(p_email)) and user_id is null
$$;

-- The students, as the partner may see them: addresses they added themselves (with whether that person joined and
-- when last active); students who only came through the link without an address, as a number. Never who paid.
create function partner_students_list() returns table (email text, joined_at timestamptz, last_active timestamptz)
  language sql stable security definer set search_path = public as $$
  select s.email, s.joined_at, case when s.email is not null then p.last_seen_at end
  from partner_students s left join profiles p on p.id = s.user_id
  where s.partner_id = my_partner_id()
  order by s.joined_at desc nulls last, s.added_at desc
$$;

-- Per month: payments by their students, what they earned, what is payable, what was paid out.
create function partner_months() returns table (month date, payments bigint, earned bigint, payable bigint,
                                                paid_out bigint, currency text)
  language sql stable security definer set search_path = public as $$
  with e as (
    select date_trunc('month', paid_at)::date as month, currency, count(*) as payments, sum(share) as earned,
           sum(share) filter (where payable) as payable
    from partner_earnings where partner_id = my_partner_id() group by 1, 2
  )
  select e.month, e.payments, e.earned, coalesce(e.payable, 0), coalesce(o.amount, 0), e.currency
  from e left join partner_payouts o on o.partner_id = my_partner_id() and o.month = e.month and o.currency = e.currency
  order by e.month desc
$$;

-- Where a partner link goes (web/proxy.ts): the partner's edition. Public, as the link itself is.
create function partner_edition(p_code text) returns text
  language sql stable security definer set search_path = public as $$
  select edition from partners where code = lower(p_code)
$$;

-- Is this code still free? (the sign-up form checks while typing)
create function partner_code_free(p_code text) returns boolean
  language sql stable security definer set search_path = public as $$
  select not exists (select 1 from partners where code = lower(p_code))
$$;

revoke all on function my_partner_id(), become_partner(text, text, text), partner_update(text, text, text, text),
  partner_add_students(text[]), partner_remove_student(text), partner_students_list(), partner_months()
  from public, anon;
grant execute on function become_partner(text, text, text), partner_update(text, text, text, text),
  partner_add_students(text[]), partner_remove_student(text), partner_students_list(), partner_months()
  to authenticated;
grant execute on function partner_edition(text), partner_code_free(text) to anon, authenticated;

-- The partner's own row (their code, name, payout details).
create policy "own partner row" on partners for select to authenticated using (user_id = (select auth.uid()));
