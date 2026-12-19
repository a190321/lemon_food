# 寶貝吃什麼 v2 規格

> 狀態：已確認，P1 開發中
> 目標：把目前的單一 HTML 與 Google 試算表版本，改寫成可以多家庭使用、食譜可以分享的網頁應用程式。

---

## 1. 目標與範圍

### 要做的
- 以**家庭**為單位共用資料，例如兩個大人用各自的帳號，看到同一份資料。
- 可以設定多個**寶寶**，記錄和備餐都能指定給哪個寶寶。
- **食譜**可以新增、編輯、搜尋，並能**公開分享**給其他家庭。
- **備餐計畫**：選食譜排進每一天，**自動產生採買清單**。
- **用餐記錄**：反應、吃了多少、備註，可以連到食譜與計畫。
- 品質要達到可以對外上線：有登入、資料隔離、權限寫在資料庫層、有自動化測試、有部署流程。

### 不做的
- **離線使用**：沒有網路時顯示錯誤並保留表單內容，不做離線寫入佇列。
- 原生 App（iOS、Android）：以 PWA 加入主畫面替代。
- 多語系：只有繁體中文。程式裡的文字集中管理，之後要加語言比較容易。
- 營養素計算、付費功能。

---

## 2. 技術選型

| 項目 | 選擇 |
|---|---|
| 前端框架 | Vue 3（Composition API、`<script setup>`）+ TypeScript |
| 建置 | Vite |
| 路由／狀態 | Vue Router、Pinia |
| 樣式 | Tailwind CSS，沿用現有的檸檬配色作為 design token |
| PWA | vite-plugin-pwa：可加入主畫面；有新版時提示「點一下更新」，不提供離線資料 |
| 後端 | Supabase：Postgres、Auth、Storage、Row Level Security |
| 型別 | `supabase gen types typescript` 依 schema 自動產生 |
| 測試 | Vitest（邏輯與元件）、Playwright（端對端流程） |
| 部署 | Cloudflare Pages：`main` 分支自動部署正式站，每個 PR 都有預覽網址 |
| 資料庫版本控管 | Supabase CLI migrations，放在 `supabase/migrations/` |

**環境變數**（Cloudflare Pages 與 `.env.local`）
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`：這是公開金鑰，資料安全由 RLS 保證。
- **service role key 絕對不能放進前端或 repo。**

---

## 3. 資料模型

### 3.1 關聯概覽

```
auth.users ─1:1─ profiles
                   │
households ─1:n─ household_members ─n:1─ profiles
    │
    ├─1:n─ household_invites
    ├─1:n─ babies ─1:n─ baby_avoid_ingredients ─n:1─ ingredients
    ├─1:n─ recipes ─1:n─ recipe_ingredients ─n:1─ ingredients
    │        └─1:n─ recipe_steps
    ├─1:n─ recipe_saves ─n:1─ recipes（可以是別的家庭的公開食譜）
    ├─1:n─ meal_plans ─1:n─ plan_items ─n:1─ recipes / babies
    │        └─1:n─ shopping_checks ─n:1─ ingredients
    └─1:n─ meal_logs ─n:1─ babies / recipes / plan_items
```

### 3.2 Schema

```sql
-- ========== 帳號與家庭 ==========
create table profiles (
  id            uuid primary key references auth.users on delete cascade,
  display_name  text not null default '',
  created_at    timestamptz not null default now()
);

create table households (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  created_by  uuid not null references profiles,
  created_at  timestamptz not null default now()
);

create table household_members (
  household_id  uuid not null references households on delete cascade,
  user_id       uuid not null references profiles on delete cascade,
  role          text not null check (role in ('owner','member')),
  joined_at     timestamptz not null default now(),
  primary key (household_id, user_id)
);

create table household_invites (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households on delete cascade,
  code          text not null unique,          -- 8 碼隨機字元，用邀請連結帶入
  created_by    uuid not null references profiles,
  expires_at    timestamptz not null default now() + interval '7 days',
  used_by       uuid references profiles,
  used_at       timestamptz
);

-- ========== 寶寶 ==========
create table babies (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households on delete cascade,
  nickname      text not null,
  birth_date    date,                          -- 用來算月齡，可以不填
  notes         text not null default '',
  avatar_path   text,                          -- Storage: baby-avatars（私有）
  archived_at   timestamptz,                   -- 不再使用時封存，保留歷史記錄
  created_at    timestamptz not null default now()
);

-- ========== 食材字典 ==========
create table ingredients (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,            -- 標準名稱，例如「洋蔥」
  category    text not null default 'other'
              check (category in ('grain','meat','seafood','egg_dairy','vegetable','fruit','mushroom','bean','seasoning','other')),
  allergens   text[] not null default '{}',    -- 例如 {'fish'}, {'milk'}, {'egg'}
  created_by  uuid references profiles,
  created_at  timestamptz not null default now()
);

create table baby_avoid_ingredients (
  baby_id        uuid not null references babies on delete cascade,
  ingredient_id  uuid not null references ingredients,
  reason         text not null check (reason in ('allergy','avoid')),
  note           text not null default '',
  primary key (baby_id, ingredient_id)
);

-- ========== 食譜 ==========
create table recipes (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references households,
  author_id       uuid not null references profiles,
  title           text not null,
  description     text not null default '',
  servings        int  not null default 1 check (servings > 0),   -- 這份食材做出幾份
  min_age_months  int  check (min_age_months >= 0),
  source_url      text,
  source_credit   text not null default '',     -- 例如「伊婷的親子共食食譜」
  tags            text[] not null default '{}',
  cover_path      text,                         -- Storage: recipe-covers（公開讀取）
  visibility      text not null default 'household' check (visibility in ('household','public')),
  forked_from     uuid references recipes,
  deleted_at      timestamptz,                  -- 軟刪除
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table recipe_ingredients (
  id             uuid primary key default gen_random_uuid(),
  recipe_id      uuid not null references recipes on delete cascade,
  ingredient_id  uuid not null references ingredients,
  quantity       numeric check (quantity > 0),  -- 可以留空，例如「適量」
  unit           text not null default '',      -- g、ml、顆、片、杯、包…
  prep_note      text not null default '',      -- 例如「切小丁」「去刺」
  position       int  not null
);

create table recipe_steps (
  id         uuid primary key default gen_random_uuid(),
  recipe_id  uuid not null references recipes on delete cascade,
  position   int  not null,
  body       text not null
);

create table recipe_saves (
  household_id  uuid not null references households on delete cascade,
  recipe_id     uuid not null references recipes,
  saved_by      uuid not null references profiles,
  saved_at      timestamptz not null default now(),
  primary key (household_id, recipe_id)
);

create table recipe_reports (                  -- 預留：檢舉公開食譜，v1 只收資料
  id           uuid primary key default gen_random_uuid(),
  recipe_id    uuid not null references recipes,
  reporter_id  uuid not null references profiles,
  reason       text not null,
  status       text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at   timestamptz not null default now()
);

-- ========== 備餐計畫 ==========
create table meal_plans (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households on delete cascade,
  title         text not null default '',
  start_date    date not null,
  end_date      date not null check (end_date >= start_date),
  notes         text not null default '',        -- 例如「一次煮完的順序」
  created_by    uuid not null references profiles,
  created_at    timestamptz not null default now()
);

create table plan_items (
  id         uuid primary key default gen_random_uuid(),
  plan_id    uuid not null references meal_plans on delete cascade,
  date       date not null,
  meal       text not null check (meal in ('breakfast','lunch','dinner','snack')),
  recipe_id  uuid not null references recipes,
  portions   numeric not null default 1 check (portions > 0),
  baby_id    uuid references babies               -- 不填 = 家裡所有寶寶
);

create table shopping_checks (
  plan_id        uuid not null references meal_plans on delete cascade,
  ingredient_id  uuid not null references ingredients,
  unit           text not null default '',
  checked_by     uuid not null references profiles,
  checked_at     timestamptz not null default now(),
  primary key (plan_id, ingredient_id, unit)
);

-- ========== 用餐記錄 ==========
create table meal_logs (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households on delete cascade,
  baby_id       uuid not null references babies,
  date          date not null,                    -- 使用者的本地日期，不存時間，避免時區問題
  meal          text check (meal in ('breakfast','lunch','dinner','snack')),
  recipe_id     uuid references recipes,
  plan_item_id  uuid references plan_items on delete set null,
  dish_name     text not null,                    -- 沒有連食譜時用；有連食譜時存當下的名稱快照
  reaction      text check (reaction in ('love','ok','refuse')),
  amount        text check (amount in ('all','most','half','few')),
  note          text not null default '',
  created_by    uuid not null references profiles,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index on meal_logs (household_id, date desc);
create index on meal_logs (baby_id, date desc);
create index on recipes (visibility) where deleted_at is null;
create index on plan_items (plan_id, date);
```

### 3.3 設計說明
- **反應和份量的值用英文代碼**，例如 `love`，畫面顯示成「愛吃」。之後要改文字或加語言，都不用改資料。
- **`dish_name` 一律存值**：連了食譜也存，這樣食譜之後改名或刪除，記錄還是看得懂。
- **份數換算**：一道食譜需要的總份數 = 計畫中該食譜所有 `plan_items.portions` 的總和。換算倍率 = 總份數 ÷ `recipes.servings`。
- **採買清單不存表**：由 `plan_items` 加上 `recipe_ingredients` 即時算出，用「食材 + 單位」合併；單位不同的就分開列。`shopping_checks` 只記錄勾選狀態，兩個人會看到同步的勾選。
- **`updated_at`** 用 trigger 自動更新。
- **註冊時**用 trigger 自動建立 `profiles`。

---

## 4. 權限（Row Level Security）

所有資料表都啟用 RLS。共用的輔助函式：

```sql
create function is_member(hid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from household_members
                 where household_id = hid and user_id = auth.uid());
$$;
```

| 資料表 | 讀取 | 新增、修改、刪除 |
|---|---|---|
| profiles | 自己，以及同家庭的成員 | 只能改自己 |
| households | 成員 | 建立：任何登入者（同時成為 owner）；修改和刪除：owner |
| household_members | 同家庭的成員 | 由邀請流程的 RPC 加入；owner 可以移除別人；自己可以退出 |
| household_invites | 該家庭成員 | 成員可以建立；用 RPC `accept_invite(code)` 兌換 |
| babies、baby_avoid_ingredients | 該家庭成員 | 該家庭成員 |
| ingredients | 所有登入者 | 新增：所有登入者；修改：v1 不開放（之後由管理員合併重複的） |
| recipes | `visibility = 'public'` **或** `is_member(household_id)` | 該家庭成員（軟刪除用 update） |
| recipe_ingredients、recipe_steps | 跟隨所屬的食譜 | 跟隨所屬的食譜 |
| recipe_saves | 該家庭成員 | 該家庭成員，而且只能收藏看得到的食譜 |
| recipe_reports | 只有檢舉人自己 | 登入者可以新增 |
| meal_plans、plan_items、shopping_checks | 該家庭成員 | 該家庭成員；`plan_items.recipe_id` 必須是看得到的食譜（trigger 檢查） |
| meal_logs | 該家庭成員 | 該家庭成員 |

**Storage**
- `recipe-covers`：公開讀取；只有食譜所屬家庭的成員可以寫入。
- `baby-avatars`：私有，只有該家庭成員可以讀寫。

**隱私**
- 公開食譜只會帶出作者的顯示名稱，**不會帶出家庭和寶寶的任何資料**。
- 前端查詢公開食譜時，要用只選必要欄位的 view `public_recipes`。

---

## 5. 分享規則
1. 食譜預設只有自己家庭看得到（`household`），作者可以改成公開（`public`）。
2. 公開食譜任何登入者都看得到，但**只有原家庭可以修改**。
3. 其他家庭可以：
   - **收藏**：放進「收藏」列表，可以直接排進備餐計畫。
   - **複製成我的食譜**：完整複製食材和步驟，`forked_from` 指向原食譜。複製後就是自己的，可以任意修改。
4. 原家庭刪除公開食譜時是**軟刪除**：探索頁不再顯示，但已經收藏或排進計畫的家庭仍然可以讀到，畫面上標示「原作者已移除」。
5. 公開的食譜改回只有自家看得到時，已經收藏的家庭會失去讀取權限。v1 規則：**被其他家庭收藏或使用中的食譜，不能改回只有自家看得到**，作者只能刪除（軟刪除）。

---

## 6. 頁面與流程

### 6.1 頁面清單

| 路徑 | 頁面 | 重點 |
|---|---|---|
| `/login` | 登入 | 只有 Google 登入（Supabase Auth 的 Google provider） |
| `/onboarding` | 初次設定 | 建立家庭或輸入邀請碼加入，接著新增第一個寶寶 |
| `/` | 記錄（P2）→ 今天（P4） | P2：統計、新增記錄（含「最近吃過的菜」快速帶入）、可依反應篩選的歷史記錄。P4 加入計畫後改為今天的餐點 |
| `/logs/:id` | 編輯記錄 | 可以從食譜帶入；可以從計畫項目帶入（日期、餐別、食譜、寶寶） |
| `/recipes` | 食譜 | 分頁：我們家／收藏／探索公開；可以搜尋、依標籤和月齡篩選 |
| `/recipes/:id` | 食譜詳情 | 食材（可以調整份數）、步驟、過敏警告、這道菜的歷史反應；可以收藏、複製、加入計畫 |
| `/recipes/new`、`/recipes/:id/edit` | 編輯食譜 | 食材用自動完成選取（找不到就新增到字典）、步驟可以排序 |
| `/plans` | 計畫列表 | 依週顯示 |
| `/plans/:id` | 計畫 | 週曆排餐、採買清單（可以勾選，兩個人同步）、備註 |
| `/settings` | 設定 | 個人資料、家庭成員與邀請、寶寶管理（新增、編輯、封存、避開食材） |

### 6.2 寶寶選擇
- 每筆記錄都**一定要有寶寶**（`meal_logs.baby_id` 不能是空的），但使用者通常不需要手動選：
  - **只有一個寶寶**（不算已封存的）：任何地方都不顯示寶寶選擇器，新增記錄時自動帶入那個寶寶。
  - **有兩個以上**：頁首有寶寶切換，記錄和統計依目前選的寶寶篩選。新增記錄時預設帶入目前選的寶寶，需要時可以在表單裡改。目前選的寶寶記在 `localStorage`，下次打開還是同一個。
  - **從計畫項目記錄**：如果那一項有指定寶寶，就帶入那個寶寶；沒有指定的話，就依上面的規則。
- 計畫裡每一項都可以指定寶寶；只有一個寶寶時，這個欄位不顯示。
- 寶寶有設定生日時，食譜頁會顯示「適合」或「月齡未到」。
- 食譜含有寶寶**過敏**的食材時，顯示紅色警告；含有**避開**的食材時，顯示黃色提示。

### 6.3 主要流程
1. **初次使用**：登入 → 建立家庭「我們家」 → 新增寶寶「檸檬」 → 進入今天頁。
2. **邀請另一半**：設定 → 產生邀請連結 → 對方打開、登入 → 自動加入家庭。
3. **排一週備餐**：計畫 → 新增（選週） → 在每一天加入食譜 → 查看採買清單 → 去買菜時逐項打勾。
4. **記錄一餐**：今天頁點那一餐的「記錄」 → 選反應和份量 → 存檔。
5. **分享食譜**：食譜詳情 → 設為公開 → 其他家庭在探索頁收藏或複製。

### 6.4 錯誤處理（沒有離線功能）
- 存檔失敗時保留表單內容，顯示「儲存失敗，請檢查網路後再試一次」，並提供重試按鈕。
- 讀取失敗時顯示錯誤狀態和重新整理按鈕。

---

## 7. 專案結構

```
/
├─ index.html、Code.gs      舊版（GitHub Pages 仍在使用，P2 搬完資料後移到 legacy/）
├─ docs/spec.md、docs/setup.md
├─ supabase/
│  ├─ config.jsonc         本機 Supabase 設定
│  ├─ migrations/          schema、RLS、函式
│  ├─ tests/               pgTAP 的 RLS 測試（npm run db:test）
│  └─ seed.sql             開發用的假資料：預設食材字典、兩道範例食譜（P3）
├─ web/                    前端（vite.config.ts 的 root）
│  ├─ index.html、public/  PWA 圖示
│  └─ src/
│     ├─ main.ts、App.vue、router.ts
│     ├─ lib/supabase.ts   client 與錯誤訊息轉換
│     ├─ types/database.ts 自動產生（npm run db:types）
│     ├─ domain/           純邏輯與單元測試：age.ts、之後的 shopping.ts、allergy.ts
│     ├─ stores/           Pinia：auth、household（含目前選的寶寶）
│     ├─ pages/、components/
│     └─ i18n/zh-TW.ts     畫面文字與代碼對照（love → 愛吃）
├─ e2e/                    Playwright（本機用開發測試帳號登入）
└─ .github/workflows/ci.yml
```

---

## 8. 舊資料搬遷
1. 在新版的「設定 → 從舊版匯入記錄」貼上舊版 `index.html` 裡的 `API_URL`，按「讀取」。
2. 由瀏覽器直接讀取 Apps Script 的 GET 端點（有 CORS），再用**登入者自己的權限**寫入，不需要 service role key：
   - 日期依 `normalizeLegacyDate` 轉成 `YYYY-MM-DD`；缺菜名或日期無法辨識的不匯入，並顯示筆數。
   - 反應和份量轉成代碼；舊記錄的食材放進備註（「食材：…」），資訊不會遺失。
   - 原本的 id 存在 `meal_logs.legacy_id`，`unique (household_id, legacy_id)`，重複匯入會略過。
   - 有多個寶寶時可以選要匯入給誰。
   - 連結食譜留到 P3（屆時依菜名對應）。
3. 新版上線並確認資料正確後，舊的 GitHub Pages 頁面改成導向新網址，Apps Script 部署停用。

---

## 9. 分階段

| 階段 | 範圍 | 完成標準 |
|---|---|---|
| **P1 基礎** | 建立 Vite 專案、Tailwind、PWA、Cloudflare Pages 部署；Supabase schema 與 RLS；登入、onboarding、邀請、寶寶管理 | 兩個帳號能加入同一個家庭；RLS 測試證明別的家庭讀不到資料 |
| **P2 記錄** | 記錄的新增、修改、刪除、統計、篩選；搬遷舊資料 | 舊記錄全部出現且日期正確；可以取代舊版日常使用 |
| **P3 食譜** | 食譜的新增、修改、刪除、食材字典、份數換算、封面圖、過敏與月齡提示 | 兩道現有食譜改用資料呈現，內容與現在的備餐卡一致 |
| **P4 計畫** | 週計畫、採買清單合併、勾選同步、從計畫記錄 | 重現現在「牛肉 3 份、鮭魚 2 份」的備餐卡與採買清單 |
| **P5 分享** | 公開、探索、收藏、複製、檢舉欄位；`public_recipes` view；隱私檢查 | 另一個測試家庭能看到、收藏、複製，但不能修改；看不到任何寶寶資料 |
| **P6 上線準備** | 隱私權政策與服務條款頁、刪除帳號與資料、錯誤監控、資料庫備份排程、效能檢查 | 正式網域上線 |

---

## 10. 測試策略
- **RLS 測試**：用兩個測試家庭各自的 JWT 對每個資料表做讀寫，確認不會越權。這是上線前的必要條件。
- **單元測試**：採買清單合併（同單位加總、不同單位分開、份數換算）、月齡計算、過敏比對。
- **E2E 測試**：onboarding → 新增食譜 → 排計畫 → 記錄 → 統計。
- CI：GitHub Actions 在每個 PR 跑 lint、型別檢查、Vitest；Playwright 對 Cloudflare 的預覽網址執行。

---

## 11. 已決定事項

1. **App 名稱與網域**：正式名稱「寶貝吃什麼」（原本叫「檸檬煮食」）。**不買網域**，正式站也用 Cloudflare 免費的 `*.workers.dev` 網址。名稱集中放在 `src/i18n/zh-TW.ts` 和 PWA manifest，之後改名只要改這兩處。
2. **食材字典**：migration `20261219020000_p3_recipes.sql` 內建約 110 種常見的副食品食材，包含分類與過敏原標記。使用者新增的食材 v1 不審核，直接可用；重複的之後由管理員合併（把 `recipe_ingredients` 改指到同一筆再刪除）。
3. **單位換算**：v1 只合併**完全相同**的單位。換算（g 和 kg、ml 和杯）等實際使用後確認有需要再做；`domain/shopping.ts` 預留換算表的介面。
4. **公開內容管理**：v1 由專案擁有者在 Supabase Dashboard 處理 `recipe_reports`，下架方式是把該食譜設為軟刪除。管理後台等 P6 之後，使用者變多再做。

## 12. 開發環境

- **本機開發**：用 Docker Desktop 執行 `npx supabase start`，在本機跑完整的 Supabase（Postgres、Auth、Storage）。migration、seed、RLS 測試都在本機執行，`npx supabase db reset` 可以隨時重置。
- **雲端**：只開一個 Supabase 專案作為正式環境，migration 用 `npx supabase db push` 推上去。
- **本機登入**：本機的 Supabase 也設定 Google provider（用同一個 OAuth client，另外加上本機的 redirect URL）。RLS 測試不經過 Google，直接用 service role 建立測試使用者並取得 JWT。
- 需要 Node.js LTS（含 npm）和 Docker Desktop。Supabase CLI 用 `npx supabase` 執行，不另外安裝。
