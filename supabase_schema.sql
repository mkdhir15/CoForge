-- CoForge PostgreSQL Schema + Row-Level Security (RLS)
-- Target Supabase Project: https://cltjegorecgseqyfcuxv.supabase.co

create extension if not exists "pgcrypto";

-- 1. Founders Table (Public discovery fields only; private contact lives in private_contacts)
create table if not exists public.founders (
  id uuid primary key references auth.users(id) on delete cascade,
  founder_name text not null,
  founder_title text not null,
  avatar_initials text not null,
  startup_name text not null,
  one_line_pitch text not null,
  description text not null,
  location text not null,
  stage text not null check (stage in ('Idea', 'MVP', 'Early Traction', 'Funded')),
  roles_needed text[] not null default '{}',
  tech_stack text[] not null default '{}',
  compensation_offered text[] not null default '{}',
  compensation_details text not null,
  commitment text not null check (commitment in ('Full-time', 'Part-time')),
  startup_domain_or_linkedin text not null,
  website_url text,
  zero_fee_pledge_accepted boolean not null default false,
  verification_status text not null default 'verified'
    check (verification_status in ('verified', 'pending', 'rejected', 'suspended')),
  verification_notes text,
  flag_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Builders Table (Public discovery & Proof-of-Work fields)
create table if not exists public.builders (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  avatar_initials text not null,
  headline text not null,
  bio text not null,
  location text not null,
  tech_stack text[] not null default '{}',
  roles_open_to text[] not null default '{}',
  commitment_preference text not null
    check (commitment_preference in ('Co-Founder / Equity', 'Part-Time Sprint', 'Full-Time Founding Role')),
  compensation_preference text[] not null default '{}',
  proof_of_work_url text not null,
  resume_url text,
  proof_of_work jsonb not null,
  verification_status text not null default 'verified'
    check (verification_status in ('verified', 'pending', 'rejected', 'suspended')),
  verification_notes text,
  flag_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Private Contacts Table (Strictly locked behind RLS until a mutual match exists)
create table if not exists public.private_contacts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  linkedin_url text not null,
  github_url text,
  resume_url text,
  whatsapp text,
  updated_at timestamptz not null default now()
);

-- 4. Swipes Table
create table if not exists public.swipes (
  id uuid primary key default gen_random_uuid(),
  actor_role text not null check (actor_role in ('founder', 'builder')),
  actor_id uuid not null references auth.users(id) on delete cascade,
  target_id uuid not null references auth.users(id) on delete cascade,
  decision text not null check (decision in ('pass', 'interest')),
  created_at timestamptz not null default now(),
  unique (actor_id, target_id)
);

-- 5. Matches Table (Created atomically on reciprocal interest)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  founder_id uuid not null references public.founders(id) on delete cascade,
  builder_id uuid not null references public.builders(id) on delete cascade,
  role_context text not null check (role_context in ('Co-founder', 'Intern', 'Early Hire')),
  mutual_note text not null,
  contact_unlocked boolean not null default true,
  checkin_48h_sent boolean not null default false,
  match_outcome text not null default 'pending'
    check (match_outcome in ('pending', 'intro_call_held', 'trial_sprint_started', 'partnership_formed', 'no_response')),
  matched_at timestamptz not null default now(),
  unique (founder_id, builder_id)
);

-- 6. Safety Reports Table
create table if not exists public.safety_reports (
  id uuid primary key default gen_random_uuid(),
  target_id uuid not null,
  target_name text not null,
  target_role text not null check (target_role in ('founder', 'builder')),
  reported_by uuid not null references auth.users(id) on delete cascade,
  reported_by_role text not null check (reported_by_role in ('founder', 'builder')),
  report_category text not null
    check (report_category in ('fee_demand', 'spam_or_fake', 'harassment', 'misrepresentation')),
  details text not null,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  moderation_action text not null default 'none'
    check (moderation_action in ('none', 'warning', 'suspended', 'banned')),
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security on all tables
alter table public.founders enable row level security;
alter table public.builders enable row level security;
alter table public.private_contacts enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.safety_reports enable row level security;

-- Founders RLS Policies
drop policy if exists "Authenticated users can view active founders" on public.founders;
create policy "Authenticated users can view active founders"
  on public.founders for select
  to authenticated
  using (verification_status not in ('suspended', 'rejected') or auth.uid() = id);

drop policy if exists "Founders can insert own profile" on public.founders;
create policy "Founders can insert own profile"
  on public.founders for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Founders can update own profile" on public.founders;
create policy "Founders can update own profile"
  on public.founders for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Builders RLS Policies
drop policy if exists "Authenticated users can view active builders" on public.builders;
create policy "Authenticated users can view active builders"
  on public.builders for select
  to authenticated
  using (verification_status not in ('suspended', 'rejected') or auth.uid() = id);

drop policy if exists "Builders can insert own profile" on public.builders;
create policy "Builders can insert own profile"
  on public.builders for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Builders can update own profile" on public.builders;
create policy "Builders can update own profile"
  on public.builders for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Private Contacts RLS Policies (Only owner OR mutually matched participant)
drop policy if exists "Users can view own or matched contacts" on public.private_contacts;
create policy "Users can view own or matched contacts"
  on public.private_contacts for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.matches m
      where m.contact_unlocked = true
        and (
          (m.founder_id = auth.uid() and m.builder_id = user_id)
          or (m.builder_id = auth.uid() and m.founder_id = user_id)
        )
    )
  );

drop policy if exists "Users can upsert own private contact" on public.private_contacts;
create policy "Users can upsert own private contact"
  on public.private_contacts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own private contact" on public.private_contacts;
create policy "Users can update own private contact"
  on public.private_contacts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Swipes RLS Policies
drop policy if exists "Users can view own swipes" on public.swipes;
create policy "Users can view own swipes"
  on public.swipes for select
  to authenticated
  using (auth.uid() = actor_id);

drop policy if exists "Users can insert own swipes" on public.swipes;
create policy "Users can insert own swipes"
  on public.swipes for insert
  to authenticated
  with check (auth.uid() = actor_id);

drop policy if exists "Users can update own swipes" on public.swipes;
create policy "Users can update own swipes"
  on public.swipes for update
  to authenticated
  using (auth.uid() = actor_id)
  with check (auth.uid() = actor_id);

-- Matches RLS Policies
drop policy if exists "Matched participants can view their matches" on public.matches;
create policy "Matched participants can view their matches"
  on public.matches for select
  to authenticated
  using (auth.uid() = founder_id or auth.uid() = builder_id);

drop policy if exists "Matched participants can update outcome" on public.matches;
create policy "Matched participants can update outcome"
  on public.matches for update
  to authenticated
  using (auth.uid() = founder_id or auth.uid() = builder_id)
  with check (auth.uid() = founder_id or auth.uid() = builder_id);

-- Safety Reports RLS Policies
drop policy if exists "Users can submit safety reports" on public.safety_reports;
create policy "Users can submit safety reports"
  on public.safety_reports for insert
  to authenticated
  with check (auth.uid() = reported_by);

drop policy if exists "Users can view own submitted reports" on public.safety_reports;
create policy "Users can view own submitted reports"
  on public.safety_reports for select
  to authenticated
  using (auth.uid() = reported_by);

-- Atomic Trigger: Create mutual match with contact_unlocked = true when both sides swipe right
create or replace function public.handle_mutual_match()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  reciprocal_exists boolean;
  v_founder_id uuid;
  v_builder_id uuid;
  v_startup_name text;
  v_builder_name text;
  v_role_context text;
begin
  if new.decision <> 'interest' then
    return new;
  end if;

  select exists(
    select 1 from public.swipes
    where actor_id = new.target_id
      and target_id = new.actor_id
      and decision = 'interest'
  ) into reciprocal_exists;

  if not reciprocal_exists then
    return new;
  end if;

  if new.actor_role = 'founder' then
    v_founder_id := new.actor_id;
    v_builder_id := new.target_id;
  else
    v_founder_id := new.target_id;
    v_builder_id := new.actor_id;
  end if;

  select startup_name, coalesce(roles_needed[1], 'Early Hire')
    into v_startup_name, v_role_context
    from public.founders
    where id = v_founder_id;

  select full_name
    into v_builder_name
    from public.builders
    where id = v_builder_id;

  if v_startup_name is not null and v_builder_name is not null then
    insert into public.matches (
      founder_id,
      builder_id,
      role_context,
      mutual_note,
      contact_unlocked,
      checkin_48h_sent,
      match_outcome
    )
    values (
      v_founder_id,
      v_builder_id,
      v_role_context,
      'Mutual match confirmed between ' || v_startup_name || ' and ' || v_builder_name || '. Contact details unlocked.',
      true,
      false,
      'pending'
    )
    on conflict (founder_id, builder_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_swipe_check_mutual_match on public.swipes;
create trigger on_swipe_check_mutual_match
  after insert or update on public.swipes
  for each row
  execute function public.handle_mutual_match();
