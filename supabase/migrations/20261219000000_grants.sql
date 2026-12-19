-- 明確授權：新的 Supabase 雲端專案不會自動把 public schema 的資料表開放給 API 角色，
-- 本機則會自動授權。這裡統一成「只授權給 authenticated，anon 什麼都沒有」，
-- 讓本機和正式環境行為一致（資料列的存取範圍仍由 RLS 控制）。

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
-- RLS policy 會呼叫 is_member 等輔助函式，authenticated 需要執行權限
grant execute on all functions in schema public to authenticated;

-- 之後新增的資料表、函式也套用同樣的預設（由 migration 的執行角色 postgres 建立）
alter default privileges for role postgres in schema public revoke all on tables    from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated, public;
alter default privileges for role postgres in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges for role postgres in schema public grant execute on functions to authenticated;
