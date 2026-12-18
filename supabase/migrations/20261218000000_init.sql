-- 檸檬煮食 v2 初始 schema（見 docs/spec.md 第 3、4 節）
-- 所有資料表啟用 RLS；寫入跨表一致性的操作（建立家庭、邀請）走 security definer RPC。

-- =====================================================================
-- 共用
-- =====================================================================
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- =====================================================================
-- 帳號與家庭
-- =====================================================================
create table public.profiles (
  id            uuid primary key references auth.users on delete cascade,
  display_name  text not null default '',
  created_at    timestamptz not null default now()
);

create table public.households (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 50),
  created_by  uuid not null references public.profiles,
  created_at  timestamptz not null default now()
);

create table public.household_members (
  household_id  uuid not null references public.households on delete cascade,
  user_id       uuid not null references public.profiles on delete cascade,
  role          text not null check (role in ('owner','member')),
  joined_at     timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index on public.household_members (user_id);

create table public.household_invites (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households on delete cascade,
  code          text not null unique,
  created_by    uuid not null references public.profiles,
  expires_at    timestamptz not null default now() + interval '7 days',
  used_by       uuid references public.profiles,
  used_at       timestamptz
);

-- 註冊時自動建立 profile；Google 登入會帶 full_name / name
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email, ''), '@', 1), '')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 權限輔助函式：security definer 避免 RLS 互相遞迴
create or replace function public.is_member(hid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.household_members
                 where household_id = hid and user_id = auth.uid());
$$;

create or replace function public.is_owner(hid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.household_members
                 where household_id = hid and user_id = auth.uid() and role = 'owner');
$$;

create or replace function public.shares_household(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.household_members a
                 join public.household_members b on a.household_id = b.household_id
                 where a.user_id = auth.uid() and b.user_id = uid);
$$;

-- =====================================================================
-- 寶寶
-- =====================================================================
create table public.babies (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households on delete cascade,
  nickname      text not null check (length(trim(nickname)) between 1 and 30),
  birth_date    date,
  notes         text not null default '',
  avatar_path   text,
  archived_at   timestamptz,
  created_at    timestamptz not null default now(),
  unique (id, household_id)          -- 讓 meal_logs 用複合外鍵保證寶寶屬於同一個家庭
);
create index on public.babies (household_id);

-- =====================================================================
-- 食材字典
-- =====================================================================
create table public.ingredients (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (length(trim(name)) between 1 and 30),
  category    text not null default 'other'
              check (category in ('grain','meat','seafood','egg_dairy','vegetable','fruit','mushroom','bean','seasoning','other')),
  allergens   text[] not null default '{}',
  created_by  uuid references public.profiles default auth.uid(),
  created_at  timestamptz not null default now()
);

create table public.baby_avoid_ingredients (
  baby_id        uuid not null references public.babies on delete cascade,
  ingredient_id  uuid not null references public.ingredients,
  reason         text not null check (reason in ('allergy','avoid')),
  note           text not null default '',
  primary key (baby_id, ingredient_id)
);

-- =====================================================================
-- 食譜
-- =====================================================================
create table public.recipes (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households,
  author_id       uuid not null references public.profiles default auth.uid(),
  title           text not null check (length(trim(title)) between 1 and 60),
  description     text not null default '',
  servings        int  not null default 1 check (servings > 0),
  min_age_months  int  check (min_age_months >= 0),
  source_url      text,
  source_credit   text not null default '',
  tags            text[] not null default '{}',
  cover_path      text,
  visibility      text not null default 'household' check (visibility in ('household','public')),
  forked_from     uuid references public.recipes,
  deleted_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.recipes (household_id);
create index on public.recipes (visibility) where deleted_at is null;
create trigger recipes_updated_at before update on public.recipes
  for each row execute function public.set_updated_at();

create or replace function public.can_read_recipe(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.recipes r
                 where r.id = rid and (r.visibility = 'public' or public.is_member(r.household_id)));
$$;

create or replace function public.can_edit_recipe(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.recipes r
                 where r.id = rid and public.is_member(r.household_id));
$$;

create table public.recipe_ingredients (
  id             uuid primary key default gen_random_uuid(),
  recipe_id      uuid not null references public.recipes on delete cascade,
  ingredient_id  uuid not null references public.ingredients,
  quantity       numeric check (quantity > 0),
  unit           text not null default '',
  prep_note      text not null default '',
  position       int  not null
);
create index on public.recipe_ingredients (recipe_id);

create table public.recipe_steps (
  id         uuid primary key default gen_random_uuid(),
  recipe_id  uuid not null references public.recipes on delete cascade,
  position   int  not null,
  body       text not null
);
create index on public.recipe_steps (recipe_id);

create table public.recipe_saves (
  household_id  uuid not null references public.households on delete cascade,
  recipe_id     uuid not null references public.recipes,
  saved_by      uuid not null references public.profiles default auth.uid(),
  saved_at      timestamptz not null default now(),
  primary key (household_id, recipe_id)
);

create table public.recipe_reports (
  id           uuid primary key default gen_random_uuid(),
  recipe_id    uuid not null references public.recipes,
  reporter_id  uuid not null references public.profiles default auth.uid(),
  reason       text not null check (length(trim(reason)) between 1 and 500),
  status       text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at   timestamptz not null default now()
);

-- =====================================================================
-- 備餐計畫
-- =====================================================================
create table public.meal_plans (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households on delete cascade,
  title         text not null default '',
  start_date    date not null,
  end_date      date not null check (end_date >= start_date),
  notes         text not null default '',
  created_by    uuid not null references public.profiles default auth.uid(),
  created_at    timestamptz not null default now()
);
create index on public.meal_plans (household_id, start_date desc);

create table public.plan_items (
  id         uuid primary key default gen_random_uuid(),
  plan_id    uuid not null references public.meal_plans on delete cascade,
  date       date not null,
  meal       text not null check (meal in ('breakfast','lunch','dinner','snack')),
  recipe_id  uuid not null references public.recipes,
  portions   numeric not null default 1 check (portions > 0),
  baby_id    uuid references public.babies on delete set null
);
create index on public.plan_items (plan_id, date);

-- plan_items 的食譜必須看得到、寶寶必須屬於同一個家庭
create or replace function public.check_plan_item() returns trigger
language plpgsql security definer set search_path = '' as $$
declare hid uuid;
begin
  select household_id into hid from public.meal_plans where id = new.plan_id;
  if not exists (select 1 from public.recipes r
                 where r.id = new.recipe_id and (r.visibility = 'public' or r.household_id = hid)) then
    raise exception 'recipe not accessible' using errcode = '42501';
  end if;
  if new.baby_id is not null and not exists (select 1 from public.babies b
                 where b.id = new.baby_id and b.household_id = hid) then
    raise exception 'baby not in household' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger plan_items_check before insert or update on public.plan_items
  for each row execute function public.check_plan_item();

create table public.shopping_checks (
  plan_id        uuid not null references public.meal_plans on delete cascade,
  ingredient_id  uuid not null references public.ingredients,
  unit           text not null default '',
  checked_by     uuid not null references public.profiles default auth.uid(),
  checked_at     timestamptz not null default now(),
  primary key (plan_id, ingredient_id, unit)
);

create or replace function public.plan_household(pid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select household_id from public.meal_plans where id = pid;
$$;

-- =====================================================================
-- 用餐記錄
-- =====================================================================
create table public.meal_logs (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households on delete cascade,
  baby_id       uuid not null,
  date          date not null,
  meal          text check (meal in ('breakfast','lunch','dinner','snack')),
  recipe_id     uuid references public.recipes,
  plan_item_id  uuid references public.plan_items on delete set null,
  dish_name     text not null check (length(trim(dish_name)) between 1 and 60),
  reaction      text check (reaction in ('love','ok','refuse')),
  amount        text check (amount in ('all','most','half','few')),
  note          text not null default '',
  created_by    uuid not null references public.profiles default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  foreign key (baby_id, household_id) references public.babies (id, household_id)
);
create index on public.meal_logs (household_id, date desc);
create index on public.meal_logs (baby_id, date desc);
create trigger meal_logs_updated_at before update on public.meal_logs
  for each row execute function public.set_updated_at();

-- =====================================================================
-- RPC：家庭與邀請
-- =====================================================================
create or replace function public.create_household(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare hid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  insert into public.households (name, created_by) values (trim(p_name), auth.uid()) returning id into hid;
  insert into public.household_members (household_id, user_id, role) values (hid, auth.uid(), 'owner');
  return hid;
end $$;

create or replace function public.create_invite(p_household_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- 去掉容易看錯的 0 O 1 I
  c text;
begin
  if not public.is_member(p_household_id) then raise exception 'not a member' using errcode = '42501'; end if;
  loop
    select string_agg(substr(alphabet, 1 + (get_byte(b, i) % length(alphabet)), 1), '')
      into c
      from (select extensions.gen_random_bytes(8) as b) r, generate_series(0, 7) i;
    exit when not exists (select 1 from public.household_invites where code = c);
  end loop;
  insert into public.household_invites (household_id, code, created_by) values (p_household_id, c, auth.uid());
  return c;
end $$;

-- 加入前預覽：讓被邀請的人看到要加入哪個家庭
create or replace function public.get_invite(p_code text)
returns table (household_name text, status text)
language sql stable security definer set search_path = '' as $$
  select h.name,
         case when i.used_at is not null then 'used'
              when i.expires_at < now() then 'expired'
              else 'valid' end
  from public.household_invites i join public.households h on h.id = i.household_id
  where i.code = upper(trim(p_code)) and auth.uid() is not null;
$$;

create or replace function public.accept_invite(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare inv public.household_invites;
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  select * into inv from public.household_invites where code = upper(trim(p_code)) for update;
  if not found then raise exception 'invite not found' using errcode = 'P0002'; end if;
  if public.is_member(inv.household_id) then return inv.household_id; end if;
  if inv.used_at is not null then raise exception 'invite used' using errcode = 'P0001'; end if;
  if inv.expires_at < now() then raise exception 'invite expired' using errcode = 'P0001'; end if;
  insert into public.household_members (household_id, user_id, role) values (inv.household_id, auth.uid(), 'member');
  update public.household_invites set used_by = auth.uid(), used_at = now() where id = inv.id;
  return inv.household_id;
end $$;

revoke execute on function public.create_household(text), public.create_invite(uuid),
  public.get_invite(text), public.accept_invite(text) from public, anon;
grant execute on function public.create_household(text), public.create_invite(uuid),
  public.get_invite(text), public.accept_invite(text) to authenticated;

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.profiles               enable row level security;
alter table public.households             enable row level security;
alter table public.household_members      enable row level security;
alter table public.household_invites      enable row level security;
alter table public.babies                 enable row level security;
alter table public.ingredients            enable row level security;
alter table public.baby_avoid_ingredients enable row level security;
alter table public.recipes                enable row level security;
alter table public.recipe_ingredients     enable row level security;
alter table public.recipe_steps           enable row level security;
alter table public.recipe_saves           enable row level security;
alter table public.recipe_reports         enable row level security;
alter table public.meal_plans             enable row level security;
alter table public.plan_items             enable row level security;
alter table public.shopping_checks        enable row level security;
alter table public.meal_logs              enable row level security;

-- profiles
create policy "read self and co-members" on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_household(id));
create policy "update self" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- households（建立走 create_household RPC）
create policy "members read" on public.households for select to authenticated
  using (public.is_member(id));
create policy "owner update" on public.households for update to authenticated
  using (public.is_owner(id)) with check (public.is_owner(id));
create policy "owner delete" on public.households for delete to authenticated
  using (public.is_owner(id));

-- household_members（加入走 accept_invite RPC）
create policy "members read" on public.household_members for select to authenticated
  using (public.is_member(household_id));
create policy "leave or owner removes" on public.household_members for delete to authenticated
  using (user_id = auth.uid() or public.is_owner(household_id));

-- household_invites（建立走 create_invite RPC）
create policy "members read" on public.household_invites for select to authenticated
  using (public.is_member(household_id));
create policy "members delete" on public.household_invites for delete to authenticated
  using (public.is_member(household_id));

-- babies
create policy "members all" on public.babies for all to authenticated
  using (public.is_member(household_id)) with check (public.is_member(household_id));

create policy "members all" on public.baby_avoid_ingredients for all to authenticated
  using (exists (select 1 from public.babies b where b.id = baby_id and public.is_member(b.household_id)))
  with check (exists (select 1 from public.babies b where b.id = baby_id and public.is_member(b.household_id)));

-- ingredients
create policy "anyone read" on public.ingredients for select to authenticated using (true);
create policy "anyone add" on public.ingredients for insert to authenticated
  with check (created_by = auth.uid());

-- recipes（沒有 delete policy：一律軟刪除）
create policy "public or members read" on public.recipes for select to authenticated
  using (visibility = 'public' or public.is_member(household_id));
create policy "members insert" on public.recipes for insert to authenticated
  with check (public.is_member(household_id) and author_id = auth.uid());
create policy "members update" on public.recipes for update to authenticated
  using (public.is_member(household_id)) with check (public.is_member(household_id));

create policy "follow recipe read" on public.recipe_ingredients for select to authenticated
  using (public.can_read_recipe(recipe_id));
create policy "follow recipe write" on public.recipe_ingredients for all to authenticated
  using (public.can_edit_recipe(recipe_id)) with check (public.can_edit_recipe(recipe_id));

create policy "follow recipe read" on public.recipe_steps for select to authenticated
  using (public.can_read_recipe(recipe_id));
create policy "follow recipe write" on public.recipe_steps for all to authenticated
  using (public.can_edit_recipe(recipe_id)) with check (public.can_edit_recipe(recipe_id));

create policy "members read" on public.recipe_saves for select to authenticated
  using (public.is_member(household_id));
create policy "members save visible" on public.recipe_saves for insert to authenticated
  with check (public.is_member(household_id) and saved_by = auth.uid() and public.can_read_recipe(recipe_id));
create policy "members delete" on public.recipe_saves for delete to authenticated
  using (public.is_member(household_id));

create policy "reporter read" on public.recipe_reports for select to authenticated
  using (reporter_id = auth.uid());
create policy "report visible" on public.recipe_reports for insert to authenticated
  with check (reporter_id = auth.uid() and public.can_read_recipe(recipe_id));

-- 備餐計畫
create policy "members all" on public.meal_plans for all to authenticated
  using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "members all" on public.plan_items for all to authenticated
  using (public.is_member(public.plan_household(plan_id)))
  with check (public.is_member(public.plan_household(plan_id)));
create policy "members all" on public.shopping_checks for all to authenticated
  using (public.is_member(public.plan_household(plan_id)))
  with check (public.is_member(public.plan_household(plan_id)));

-- 用餐記錄
create policy "members all" on public.meal_logs for all to authenticated
  using (public.is_member(household_id))
  with check (public.is_member(household_id) and (recipe_id is null or public.can_read_recipe(recipe_id)));
