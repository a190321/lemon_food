-- RLS 測試：npm run db:test
-- 角色：A = 家庭 A 的擁有者；B = 被 A 邀請加入的成員；C = 另一個家庭（外人）
begin;
create extension if not exists pgtap with schema extensions;
select plan(46);

-- ---------- 測試工具 ----------
create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;
create function pg_temp.logout() returns void language sql as $$
  reset role;
  select set_config('request.jwt.claims', '', true);
$$;

-- 測試用暫存表（交易結束會 rollback）
create schema t;
create table t.ids (k text primary key, v uuid);
create table t.codes (code text);
grant usage on schema t to authenticated, anon;
grant all on all tables in schema t to authenticated, anon;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', '{"full_name":"媽媽"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', '{"full_name":"爸爸"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', '{}');

select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000a'), '媽媽',
  '註冊時用 Google 名稱建立 profile');
select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000c'), 'c',
  '沒有名稱時用 email 前綴');

-- ---------- A 建立家庭、寶寶、食譜、記錄 ----------
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
insert into t.ids values ('hA', create_household('我們家'));
select is((select role from household_members where household_id = (select v from t.ids where k='hA')), 'owner',
  'create_household 讓建立者成為 owner');
insert into babies (household_id, nickname) select v, '檸檬' from t.ids where k='hA';
insert into t.ids select 'baby', id from babies where nickname = '檸檬';
insert into ingredients (name) values ('測試洋蔥');
insert into recipes (household_id, title) select v, '私房燉飯' from t.ids where k='hA';
insert into recipes (household_id, title, visibility) select v, '公開炊飯', 'public' from t.ids where k='hA';
insert into t.ids select 'rPriv', id from recipes where title = '私房燉飯';
insert into t.ids select 'rPub', id from recipes where title = '公開炊飯';
insert into meal_logs (household_id, baby_id, date, dish_name, reaction)
  select (select v from t.ids where k='hA'), (select v from t.ids where k='baby'), '2026-12-18', '私房燉飯', 'love';
select is((select count(*) from meal_logs)::int, 1, 'A 看得到自己的記錄');
select lives_ok($$ select create_invite((select v from t.ids where k='hA')) $$, 'A 可以建立邀請');
-- 儲存食譜（P3）
insert into meal_logs (household_id, baby_id, date, dish_name)
  select (select v from t.ids where k='hA'), (select v from t.ids where k='baby'), '2026-12-17', '南瓜粥';
insert into t.ids select 'rSoup', save_recipe(jsonb_build_object(
  'household_id', (select v from t.ids where k='hA'), 'title', '南瓜粥', 'servings', 2, 'tags', '["粥"]'::jsonb,
  'ingredients', '[{"name":"南瓜","quantity":"100","unit":"g"},{"name":"測試新食材","quantity":"","unit":"適量"},{"name":"  "}]'::jsonb,
  'steps', '["蒸熟南瓜", "", "  壓泥  "]'::jsonb));
select is((select count(*) from recipe_ingredients where recipe_id = (select v from t.ids where k='rSoup'))::int, 2,
  'save_recipe 寫入食材，略過空白名稱');
select is((select array_agg(body order by position) from recipe_steps where recipe_id = (select v from t.ids where k='rSoup')),
  array['蒸熟南瓜','壓泥'], 'save_recipe 寫入步驟，略過空白並去掉前後空白');
select ok(exists(select 1 from ingredients where name = '測試新食材' and created_by = '00000000-0000-0000-0000-00000000000a'),
  '找不到的食材自動加入字典');
select is((select recipe_id from meal_logs where dish_name = '南瓜粥'), (select v from t.ids where k='rSoup'),
  '新增食譜時自動連結同名的記錄');
insert into t.codes select code from household_invites;
select pg_temp.logout();

-- ---------- C（外人）什麼都看不到、改不到 ----------
select pg_temp.login('00000000-0000-0000-0000-00000000000c');
select is((select count(*) from households)::int, 0, 'C 看不到 A 的家庭');
select is((select count(*) from household_members)::int, 0, 'C 看不到 A 的成員');
select is((select count(*) from babies)::int, 0, 'C 看不到 A 的寶寶');
select is((select count(*) from meal_logs)::int, 0, 'C 看不到 A 的記錄');
select is((select count(*) from household_invites)::int, 0, 'C 看不到 A 的邀請碼');
select is((select count(*) from profiles)::int, 1, 'C 只看得到自己的 profile');
select throws_ok($$ insert into babies (household_id, nickname) select v, '入侵' from t.ids where k='hA' $$,
  '42501', null, 'C 不能在 A 的家庭新增寶寶');
select throws_ok($$ select create_invite((select v from t.ids where k='hA')) $$,
  '42501', null, 'C 不能替 A 的家庭建立邀請');
update babies set nickname = '改掉' where id = (select v from t.ids where k='baby');
delete from meal_logs;
select pg_temp.logout();
select is((select nickname from babies where id = (select v from t.ids where k='baby')), '檸檬', 'C 改不到 A 的寶寶');
select is((select count(*) from meal_logs where household_id = (select v from t.ids where k='hA'))::int, 2, 'C 刪不到 A 的記錄');

-- ---------- 食譜分享 ----------
select pg_temp.login('00000000-0000-0000-0000-00000000000c');
insert into t.ids values ('hC', create_household('別人家'));
select is((select count(*) from recipes)::int, 1, 'C 只看得到公開食譜');
select is((select title from recipes), '公開炊飯', 'C 看到的是公開的那道');
update recipes set title = '被改了' where id = (select v from t.ids where k='rPub');
select lives_ok($$ insert into recipe_saves (household_id, recipe_id)
  select (select v from t.ids where k='hC'), (select v from t.ids where k='rPub') $$, 'C 可以收藏公開食譜');
select throws_ok($$ insert into recipe_saves (household_id, recipe_id)
  select (select v from t.ids where k='hC'), (select v from t.ids where k='rPriv') $$,
  '42501', null, 'C 不能收藏私人食譜');
select throws_ok($$ insert into recipes (household_id, title) select v, '冒名' from t.ids where k='hA' $$,
  '42501', null, 'C 不能在 A 的家庭新增食譜');
select throws_ok($$ insert into meal_logs (household_id, baby_id, date, dish_name)
  select (select v from t.ids where k='hC'), (select v from t.ids where k='baby'), '2026-12-18', 'x' $$,
  '23503', null, 'C 不能用 A 的寶寶寫記錄（複合外鍵）');
select throws_ok($$ select save_recipe(jsonb_build_object('household_id', (select v from t.ids where k='hA'), 'title', '冒名')) $$,
  '42501', null, 'C 不能用 save_recipe 在 A 的家庭新增食譜');
select throws_ok($$ select save_recipe(jsonb_build_object('id', (select v from t.ids where k='rPub'), 'title', '被改了')) $$,
  'P0002', 'recipe not found', 'C 不能用 save_recipe 修改 A 的公開食譜');
select pg_temp.logout();
select is((select title from recipes where id = (select v from t.ids where k='rPub')), '公開炊飯', 'C 改不到 A 的公開食譜');

-- ---------- 邀請流程 ----------
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select is((select status from get_invite((select code from t.codes))), 'valid', 'B 可以預覽有效的邀請');
select is(accept_invite(lower((select code from t.codes))), (select v from t.ids where k='hA'), 'B 接受邀請（大小寫不拘）');
select is((select count(*) from babies)::int, 1, 'B 加入後看得到寶寶');
select is((select count(*) from profiles)::int, 2, 'B 看得到 A 和自己的 profile');
select is((select count(*) from recipes)::int, 3, 'B 看得到家庭的三道食譜');
delete from household_members where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.logout();
select is((select count(*) from household_members where household_id = (select v from t.ids where k='hA'))::int, 2,
  'B（一般成員）不能移除 owner');

select pg_temp.login('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select accept_invite((select code from t.codes)) $$, 'P0001', 'invite used', '邀請碼只能用一次');
select throws_ok($$ select accept_invite('NOPE1234') $$, 'P0002', 'invite not found', '不存在的邀請碼');
select pg_temp.logout();

update household_invites set used_at = null, used_by = null, expires_at = now() - interval '1 day';
select pg_temp.login('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select accept_invite((select code from t.codes)) $$, 'P0001', 'invite expired', '過期的邀請碼不能用');
select pg_temp.logout();

-- ---------- 預計要煮、採買勾選 ----------
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select lives_ok($$ insert into cook_items (household_id, recipe_id, servings, date)
  select (select v from t.ids where k='hA'), (select v from t.ids where k='rSoup'), 2, '2026-12-22' $$, 'B 可以把食譜加入預計要煮');
select lives_ok($$ insert into shopping_checks (household_id, ingredient_id, unit)
  select (select v from t.ids where k='hA'), id, 'g' from ingredients where name = '南瓜' $$, 'B 可以勾選採買項目');
select pg_temp.logout();

select pg_temp.login('00000000-0000-0000-0000-00000000000c');
select is((select count(*) from cook_items)::int, 0, 'C 看不到 A 的預計要煮');
select is((select count(*) from shopping_checks)::int, 0, 'C 看不到 A 的採買勾選');
select throws_ok($$ insert into cook_items (household_id, recipe_id, servings)
  select (select v from t.ids where k='hA'), (select v from t.ids where k='rPub'), 1 $$,
  '42501', null, 'C 不能在 A 的家庭加入預計要煮');
select throws_ok($$ insert into cook_items (household_id, recipe_id, servings)
  select (select v from t.ids where k='hC'), (select v from t.ids where k='rPriv'), 1 $$,
  '42501', null, 'C 不能把 A 的私人食譜加入自己的清單');
select lives_ok($$ insert into cook_items (household_id, recipe_id, servings)
  select (select v from t.ids where k='hC'), (select v from t.ids where k='rPub'), 1 $$, 'C 可以把公開食譜加入自己的清單');
select pg_temp.logout();
select ok((select pantry from ingredients where name = '水'), '水是常備食材，不列入採買');

-- ---------- 未登入 ----------
set local role anon;
select throws_ok($$ select count(*) from babies $$, '42501', null, '未登入的 anon 沒有任何資料表權限');
reset role;

select * from finish();
rollback;
