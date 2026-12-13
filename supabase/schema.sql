-- 哈比島 Supabase 資料庫結構
-- 用法：Supabase 後台 → SQL Editor → 貼上整份 → Run（可重複執行）

create extension if not exists pgcrypto;

-- ===== 資料表 =====
create table if not exists public.families (
  id uuid primary key,
  name text not null,
  invite_code text not null unique,
  plan text not null default 'trial' check (plan in ('free','trial','family')),
  trial_ends_at timestamptz,
  caregiver_can_approve boolean not null default true,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  role text not null check (role in ('owner','coparent','caregiver')),
  status text not null default 'active' check (status in ('active','invited')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kids (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  name text not null,
  avatar text not null,
  age_band text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  kid_id uuid not null references public.kids(id) on delete cascade,
  name text not null,
  icon text not null,
  points int not null check (points between 0 and 999),
  slot text not null check (slot in ('morning','afterschool','bedtime')),
  repeat jsonb not null,
  auto_approve boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.checkins (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  kid_id uuid not null references public.kids(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  date text not null,
  status text not null check (status in ('pending','approved','rejected')),
  note text,
  by_member_id uuid,
  reviewed_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ledger (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  kid_id uuid not null references public.kids(id) on delete cascade,
  delta int not null,
  reason text not null,
  ref_id uuid,
  by_member_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wishes (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  kid_id uuid not null references public.kids(id) on delete cascade,
  name text not null,
  cost int not null,
  status text not null check (status in ('active','proposed','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wish_requests (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  kid_id uuid not null references public.kids(id) on delete cascade,
  wish_id uuid not null references public.wishes(id) on delete cascade,
  status text not null check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists members_user_idx on public.members(user_id);
create index if not exists checkins_family_idx on public.checkins(family_id, date);
create index if not exists ledger_kid_idx on public.ledger(kid_id);

-- ===== 權限：只有同一個家庭的成員看得到、改得到 =====
create or replace function public.is_member(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members m where m.family_id = fid and m.user_id = auth.uid());
$$;

alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.kids enable row level security;
alter table public.tasks enable row level security;
alter table public.checkins enable row level security;
alter table public.ledger enable row level security;
alter table public.wishes enable row level security;
alter table public.wish_requests enable row level security;

drop policy if exists fam_select on public.families;
drop policy if exists fam_insert on public.families;
drop policy if exists fam_update on public.families;
drop policy if exists fam_delete on public.families;
create policy fam_select on public.families for select using (public.is_member(id) or created_by = auth.uid());
create policy fam_insert on public.families for insert with check (created_by = auth.uid());
create policy fam_update on public.families for update using (public.is_member(id)) with check (public.is_member(id));
create policy fam_delete on public.families for delete using (created_by = auth.uid());

drop policy if exists mem_all on public.members;
drop policy if exists mem_owner_first on public.members;
create policy mem_all on public.members for all using (public.is_member(family_id)) with check (public.is_member(family_id));
-- 建立家庭的人可以先把自己加成第一位成員
create policy mem_owner_first on public.members for insert with check (
  user_id = auth.uid() and exists (select 1 from public.families f where f.id = family_id and f.created_by = auth.uid())
);

do $$
declare t text;
begin
  foreach t in array array['kids','tasks','checkins','ledger','wishes','wish_requests'] loop
    execute format('drop policy if exists %I on public.%I', t || '_all', t);
    execute format('create policy %I on public.%I for all using (public.is_member(family_id)) with check (public.is_member(family_id))', t || '_all', t);
  end loop;
end $$;

-- ===== 方案欄位只能由伺服器（後台、內購 webhook／service role）修改，App 端改不了 =====
create or replace function public.guard_family_plan() returns trigger
language plpgsql as $$
begin
  -- 只擋 App 端（authenticated／anon）的請求；後台、service role 與內購 webhook 不受限
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    new.plan := 'trial';
    new.trial_ends_at := now() + interval '7 days';
  else
    new.plan := old.plan;
    new.trial_ends_at := old.trial_ends_at;
    new.created_by := old.created_by;
  end if;
  return new;
end $$;

drop trigger if exists families_guard on public.families;
create trigger families_guard before insert or update on public.families
for each row execute function public.guard_family_plan();

-- ===== 用邀請碼加入家庭（免費版只能有 1 位大人，伺服器端也檢查） =====
create or replace function public.join_family(code text, member_name text, member_role text default 'coparent')
returns uuid language plpgsql security definer set search_path = public as $$
declare f public.families; mid uuid; adults int; paid boolean;
begin
  if auth.uid() is null then raise exception '請先登入'; end if;
  if member_role not in ('coparent','caregiver') then raise exception '角色不正確'; end if;
  select * into f from public.families where invite_code = upper(trim(code));
  if f.id is null then raise exception '找不到這個邀請碼'; end if;
  if exists (select 1 from public.members where family_id = f.id and user_id = auth.uid()) then return f.id; end if;
  paid := f.plan = 'family' or (f.plan = 'trial' and f.trial_ends_at > now());
  select count(*) into adults from public.members where family_id = f.id and status = 'active';
  if not paid and adults >= 1 then raise exception '這個家庭是免費版，只能有 1 位大人'; end if;
  -- 若家長已預先建立同名的「邀請中」成員，直接認領
  update public.members set user_id = auth.uid(), status = 'active', updated_at = now()
    where family_id = f.id and user_id is null and status = 'invited' and name = trim(member_name)
    returning id into mid;
  if mid is null then
    insert into public.members (id, family_id, user_id, name, role, status)
    values (gen_random_uuid(), f.id, auth.uid(), trim(member_name), member_role, 'active');
  end if;
  return f.id;
end $$;

-- ===== 家長恢復碼（免登入模式：換手機或清除資料時用來找回家庭） =====
create table if not exists public.family_secrets (
  family_id uuid primary key references public.families(id) on delete cascade,
  recovery_hash text not null,
  updated_at timestamptz not null default now()
);
alter table public.family_secrets enable row level security; -- 不建立任何政策：App 端完全讀不到

create or replace function public.set_recovery_code(fid uuid, code text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from public.members where family_id = fid and user_id = auth.uid() and role = 'owner') then
    raise exception '只有建立家庭的家長可以設定恢復碼';
  end if;
  if length(trim(code)) < 8 then raise exception '恢復碼太短'; end if;
  insert into public.family_secrets (family_id, recovery_hash)
  values (fid, crypt(upper(trim(code)), gen_salt('bf')))
  on conflict (family_id) do update set recovery_hash = excluded.recovery_hash, updated_at = now();
end $$;

-- 用「家庭代碼（邀請碼）＋恢復碼」把目前這支手機設成家長，舊手機的家長身分會轉移過來
create or replace function public.recover_family(code text, recovery text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare f public.families; h text;
begin
  if auth.uid() is null then raise exception '請先開啟 App'; end if;
  select * into f from public.families where invite_code = upper(trim(code));
  if f.id is null then raise exception '找不到這個家庭代碼'; end if;
  select recovery_hash into h from public.family_secrets where family_id = f.id;
  if h is null or h <> crypt(upper(trim(recovery)), h) then raise exception '恢復碼不正確'; end if;
  delete from public.members where family_id = f.id and user_id = auth.uid() and role <> 'owner';
  update public.members set user_id = auth.uid(), status = 'active', updated_at = now()
    where family_id = f.id and role = 'owner';
  update public.families set created_by = auth.uid() where id = f.id;
  return f.id;
end $$;

-- ===== 刪除帳號與資料（Apple／Google 上架要求） =====
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception '請先登入'; end if;
  delete from public.families where created_by = auth.uid();   -- 自己建立的家庭（含孩子、任務、紀錄）全部刪除
  delete from public.members where user_id = auth.uid();       -- 退出別人的家庭
  delete from auth.users where id = auth.uid();                -- 刪除登入帳號
end $$;

grant execute on function public.join_family(text, text, text) to authenticated;
grant execute on function public.set_recovery_code(uuid, text) to authenticated;
grant execute on function public.recover_family(text, text) to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- ===== 即時同步 =====
do $$
declare t text;
begin
  foreach t in array array['families','members','kids','tasks','checkins','ledger','wishes','wish_requests'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- 新版 Supabase 專案不會自動開放資料表給 App 讀寫，需明確授權（資料仍受 RLS 保護）
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.families, public.members, public.kids, public.tasks,
  public.checkins, public.ledger, public.wishes, public.wish_requests
to authenticated;
grant execute on function public.is_member(uuid) to authenticated;
