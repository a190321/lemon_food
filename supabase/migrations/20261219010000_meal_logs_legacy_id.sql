-- 舊版（Google 試算表）匯入用：記住原本的 id，重複匯入時略過（P2）
alter table public.meal_logs add column legacy_id text;
alter table public.meal_logs add constraint meal_logs_household_legacy_id_key unique (household_id, legacy_id);
