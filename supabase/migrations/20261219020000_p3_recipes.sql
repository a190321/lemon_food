-- P3 食譜：預設食材字典、儲存食譜 RPC、新增食譜時自動連結同名記錄、封面照片儲存空間

-- =====================================================================
-- 預設食材字典（常見副食品食材；allergens 用代碼：egg milk fish shellfish tree_nut peanut wheat soy sesame）
-- =====================================================================
insert into public.ingredients (name, category, allergens, created_by) values
  -- 穀物與澱粉
  ('白米','grain','{}',null), ('糙米','grain','{}',null), ('燕麥','grain','{}',null), ('小米','grain','{}',null),
  ('藜麥','grain','{}',null), ('米粉','grain','{}',null), ('冬粉','grain','{}',null), ('麵條','grain','{wheat}',null),
  ('烏龍麵','grain','{wheat}',null), ('義大利麵','grain','{wheat}',null), ('吐司','grain','{wheat}',null), ('饅頭','grain','{wheat}',null),
  ('地瓜','grain','{}',null), ('馬鈴薯','grain','{}',null), ('芋頭','grain','{}',null), ('山藥','grain','{}',null),
  -- 肉類
  ('牛絞肉','meat','{}',null), ('牛肉','meat','{}',null), ('豬絞肉','meat','{}',null), ('豬肉','meat','{}',null),
  ('豬肝','meat','{}',null), ('雞胸肉','meat','{}',null), ('雞腿肉','meat','{}',null), ('雞絞肉','meat','{}',null),
  ('雞肝','meat','{}',null), ('羊肉','meat','{}',null),
  -- 海鮮
  ('鮭魚','seafood','{fish}',null), ('寶寶鮭魚','seafood','{fish}',null), ('鱈魚','seafood','{fish}',null), ('鯛魚','seafood','{fish}',null),
  ('虱目魚','seafood','{fish}',null), ('鱸魚','seafood','{fish}',null), ('吻仔魚','seafood','{fish}',null), ('鮪魚','seafood','{fish}',null),
  ('蝦仁','seafood','{shellfish}',null), ('蛤蜊','seafood','{shellfish}',null), ('干貝','seafood','{shellfish}',null), ('花枝','seafood','{shellfish}',null),
  -- 蛋奶
  ('雞蛋','egg_dairy','{egg}',null), ('蛋黃','egg_dairy','{egg}',null), ('無鹽奶油','egg_dairy','{milk}',null), ('牛奶','egg_dairy','{milk}',null),
  ('起司','egg_dairy','{milk}',null), ('寶寶起司','egg_dairy','{milk}',null), ('優格','egg_dairy','{milk}',null), ('鮮奶油','egg_dairy','{milk}',null),
  -- 蔬菜
  ('洋蔥','vegetable','{}',null), ('牛番茄','vegetable','{}',null), ('小番茄','vegetable','{}',null), ('南瓜','vegetable','{}',null),
  ('紅蘿蔔','vegetable','{}',null), ('白蘿蔔','vegetable','{}',null), ('花椰菜','vegetable','{}',null), ('青花菜','vegetable','{}',null),
  ('菠菜','vegetable','{}',null), ('高麗菜','vegetable','{}',null), ('大白菜','vegetable','{}',null), ('小白菜','vegetable','{}',null),
  ('青江菜','vegetable','{}',null), ('地瓜葉','vegetable','{}',null), ('莧菜','vegetable','{}',null), ('空心菜','vegetable','{}',null),
  ('絲瓜','vegetable','{}',null), ('櫛瓜','vegetable','{}',null), ('冬瓜','vegetable','{}',null), ('小黃瓜','vegetable','{}',null),
  ('茄子','vegetable','{}',null), ('甜椒','vegetable','{}',null), ('玉米筍','vegetable','{}',null), ('玉米','vegetable','{}',null),
  ('豌豆','vegetable','{}',null), ('毛豆','vegetable','{soy}',null), ('秋葵','vegetable','{}',null), ('蓮藕','vegetable','{}',null),
  ('牛蒡','vegetable','{}',null), ('蘆筍','vegetable','{}',null), ('四季豆','vegetable','{}',null), ('芹菜','vegetable','{}',null),
  ('蔥','vegetable','{}',null), ('薑','vegetable','{}',null), ('大蒜','vegetable','{}',null), ('九層塔','vegetable','{}',null),
  -- 水果
  ('香蕉','fruit','{}',null), ('蘋果','fruit','{}',null), ('梨子','fruit','{}',null), ('木瓜','fruit','{}',null),
  ('酪梨','fruit','{}',null), ('芒果','fruit','{}',null), ('奇異果','fruit','{}',null), ('藍莓','fruit','{}',null),
  ('草莓','fruit','{}',null), ('葡萄','fruit','{}',null), ('火龍果','fruit','{}',null), ('柳橙','fruit','{}',null),
  -- 菇類
  ('鴻禧菇','mushroom','{}',null), ('香菇','mushroom','{}',null), ('金針菇','mushroom','{}',null), ('杏鮑菇','mushroom','{}',null),
  ('秀珍菇','mushroom','{}',null), ('蘑菇','mushroom','{}',null), ('木耳','mushroom','{}',null),
  -- 豆類
  ('豆腐','bean','{soy}',null), ('豆漿','bean','{soy}',null), ('黃豆','bean','{soy}',null), ('黑豆','bean','{soy}',null),
  ('紅豆','bean','{}',null), ('綠豆','bean','{}',null), ('鷹嘴豆','bean','{}',null), ('扁豆','bean','{}',null),
  -- 調味與其他
  ('鹽','seasoning','{}',null), ('醬油','seasoning','{soy,wheat}',null), ('味噌','seasoning','{soy}',null), ('橄欖油','seasoning','{}',null),
  ('芝麻油','seasoning','{sesame}',null), ('白芝麻','seasoning','{sesame}',null), ('昆布','seasoning','{}',null), ('柴魚','seasoning','{fish}',null),
  ('海苔','seasoning','{}',null), ('水','other','{}',null), ('花生醬','other','{peanut}',null), ('杏仁','other','{tree_nut}',null),
  ('核桃','other','{tree_nut}',null), ('腰果','other','{tree_nut}',null)
on conflict (name) do nothing;

-- =====================================================================
-- 儲存食譜：食譜、食材、步驟在同一個交易裡寫入，不會只存一半。
-- security invoker：照呼叫者的 RLS 權限執行。食材名稱找不到時自動加入字典。
-- =====================================================================
create or replace function public.save_recipe(p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  rid  uuid := nullif(p->>'id', '')::uuid;
  ing  jsonb;
  iname text;
  iid  uuid;
  pos  int := 0;
  step text;
  tag_list text[] := case when jsonb_typeof(p->'tags') = 'array'
                       then array(select trim(t) from jsonb_array_elements_text(p->'tags') t where trim(t) <> '')
                       else '{}' end;
begin
  if rid is null then
    insert into public.recipes (household_id, title, description, servings, min_age_months, source_url, source_credit, tags, cover_path)
    values ((p->>'household_id')::uuid, trim(p->>'title'), coalesce(p->>'description', ''), coalesce((p->>'servings')::int, 1),
            nullif(p->>'min_age_months', '')::int, nullif(trim(coalesce(p->>'source_url', '')), ''),
            coalesce(p->>'source_credit', ''), tag_list, nullif(p->>'cover_path', ''))
    returning id into rid;
  else
    update public.recipes set
      title = trim(p->>'title'), description = coalesce(p->>'description', ''), servings = coalesce((p->>'servings')::int, 1),
      min_age_months = nullif(p->>'min_age_months', '')::int, source_url = nullif(trim(coalesce(p->>'source_url', '')), ''),
      source_credit = coalesce(p->>'source_credit', ''), tags = tag_list, cover_path = nullif(p->>'cover_path', '')
    where id = rid and deleted_at is null;
    if not found then raise exception 'recipe not found' using errcode = 'P0002'; end if;
    delete from public.recipe_ingredients where recipe_id = rid;
    delete from public.recipe_steps where recipe_id = rid;
  end if;

  for ing in select * from jsonb_array_elements(coalesce(p->'ingredients', '[]'::jsonb)) loop
    iname := trim(coalesce(ing->>'name', ''));
    continue when iname = '';
    select id into iid from public.ingredients where name = iname;
    if iid is null then
      insert into public.ingredients (name) values (iname) on conflict (name) do nothing returning id into iid;
      if iid is null then select id into iid from public.ingredients where name = iname; end if;
    end if;
    pos := pos + 1;
    insert into public.recipe_ingredients (recipe_id, ingredient_id, quantity, unit, prep_note, position)
    values (rid, iid, nullif(ing->>'quantity', '')::numeric, coalesce(ing->>'unit', ''), coalesce(ing->>'prep_note', ''), pos);
  end loop;

  pos := 0;
  for step in select jsonb_array_elements_text(coalesce(p->'steps', '[]'::jsonb)) loop
    continue when trim(step) = '';
    pos := pos + 1;
    insert into public.recipe_steps (recipe_id, position, body) values (rid, pos, trim(step));
  end loop;

  return rid;
end $$;

-- 新增食譜時，把同一個家庭裡菜名完全相同、還沒連結食譜的記錄連過來（舊記錄也能算進這道菜的紀錄）
create or replace function public.link_logs_to_new_recipe() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  update public.meal_logs set recipe_id = new.id
  where household_id = new.household_id and recipe_id is null and dish_name = new.title;
  return new;
end $$;
create trigger recipes_link_logs after insert on public.recipes
  for each row execute function public.link_logs_to_new_recipe();

-- =====================================================================
-- 封面照片：公開讀取；路徑第一層是 household_id，只有該家庭成員能寫入
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recipe-covers', 'recipe-covers', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create or replace function public.can_write_cover(object_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare hid uuid;
begin
  begin
    hid := (storage.foldername(object_name))[1]::uuid;
  exception when others then
    return false;
  end;
  return public.is_member(hid);
end $$;

create policy "recipe covers: members insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'recipe-covers' and public.can_write_cover(name));
create policy "recipe covers: members update" on storage.objects for update to authenticated
  using (bucket_id = 'recipe-covers' and public.can_write_cover(name));
create policy "recipe covers: members delete" on storage.objects for delete to authenticated
  using (bucket_id = 'recipe-covers' and public.can_write_cover(name));
