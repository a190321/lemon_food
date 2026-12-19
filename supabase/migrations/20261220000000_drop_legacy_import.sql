-- 舊版資料已經沒有了，移除匯入用的欄位（見 20261219010000_meal_logs_legacy_id.sql）
alter table public.meal_logs drop constraint if exists meal_logs_household_legacy_id_key;
alter table public.meal_logs drop column if exists legacy_id;
