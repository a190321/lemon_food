-- 預計要煮清單＋採買核對
-- 取代原本預留、還沒用到的週計畫（meal_plans / plan_items / shopping_checks）。
-- 改成一份家庭共用的清單：每道菜有份數，日期、餐別都選填；採買清單由清單即時算出，
-- 可以只算到某一天（一週買一次、幾天買一次都適用）。

-- ---------- 拿掉舊的週計畫 ----------
alter table public.meal_logs drop column if exists plan_item_id;
drop table if exists public.shopping_checks;
drop table if exists public.plan_items;
drop table if exists public.meal_plans;
drop function if exists public.check_plan_item();
drop function if exists public.plan_household(uuid);

-- ---------- 常備食材：不列入採買清單 ----------
alter table public.ingredients add column pantry boolean not null default false;
update public.ingredients set pantry = true
  where name in ('水', '開水', '冷開水', '冰塊', '鹽', '糖', '油', '沙拉油', '橄欖油', '芝麻油', '醬油');

-- ---------- 預計要煮 ----------
create table public.cook_items (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households on delete cascade,
  recipe_id     uuid not null references public.recipes,
  servings      int  not null check (servings between 1 and 99),
  date          date,                      -- 選填：預計哪天煮（週計畫、幾天一次、不排日期都可以）
  meal          text check (meal in ('breakfast','lunch','dinner','snack')),  -- 選填：一天煮幾餐因人而異
  created_by    uuid not null references public.profiles default auth.uid(),
  created_at    timestamptz not null default now()
);
create index on public.cook_items (household_id, date);

alter table public.cook_items enable row level security;
create policy "members all" on public.cook_items for all to authenticated
  using (public.is_member(household_id))
  with check (public.is_member(household_id) and public.can_read_recipe(recipe_id));

-- ---------- 採買勾選（家人同步）----------
-- 採買清單不存表；這裡只記「哪個食材＋單位已經買了」
create table public.shopping_checks (
  household_id   uuid not null references public.households on delete cascade,
  ingredient_id  uuid not null references public.ingredients,
  unit           text not null default '',
  checked_by     uuid not null references public.profiles default auth.uid(),
  checked_at     timestamptz not null default now(),
  primary key (household_id, ingredient_id, unit)
);

alter table public.shopping_checks enable row level security;
create policy "members all" on public.shopping_checks for all to authenticated
  using (public.is_member(household_id)) with check (public.is_member(household_id));

grant select, insert, update, delete on public.cook_items, public.shopping_checks to authenticated;
