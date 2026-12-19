<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { coverUrl, getRecipe, saveRecipe, softDeleteRecipe, uploadCover } from '@/lib/recipes'
import { compressImage } from '@/lib/image'
import { errorMessage } from '@/lib/supabase'
import { useHouseholdStore } from '@/stores/household'
import { useRecipesStore } from '@/stores/recipes'
import { COMMON_UNITS, SUGGESTED_TAGS, formatQuantity, parseQuantity } from '@/domain/recipes'

type Row = { key: number; name: string; quantity: string; unit: string; prep_note: string }

const route = useRoute()
const router = useRouter()
const hh = useHouseholdStore()
const rs = useRecipesStore()
const editId = route.params.id ? String(route.params.id) : null

let seq = 0
const newRow = (r: Partial<Row> = {}): Row => ({ key: ++seq, name: '', quantity: '', unit: '', prep_note: '', ...r })
const form = reactive({
  title: '', description: '', servings: 1, min_age_months: '' as string | number,
  source_url: '', source_credit: '', tags: [] as string[], cover_path: null as string | null,
  ingredients: [newRow(), newRow(), newRow()] as Row[],
  steps: ['', ''] as string[],
})
const tagInput = ref('')
const loading = ref(!!editId)
const busy = ref(false)
const uploading = ref(false)
const error = ref('')
const confirmDelete = ref(false)

rs.ensureLoaded().catch(() => {})
if (editId) {
  getRecipe(editId).then(r => {
    if (!r) { error.value = '找不到這道食譜'; return }
    Object.assign(form, {
      title: r.title, description: r.description, servings: r.servings, min_age_months: r.min_age_months ?? '',
      source_url: r.source_url ?? '', source_credit: r.source_credit, tags: [...r.tags], cover_path: r.cover_path,
      ingredients: r.recipe_ingredients.length
        ? r.recipe_ingredients.map(i => newRow({
          name: i.ingredients?.name ?? '', quantity: formatQuantity(i.quantity), unit: i.unit, prep_note: i.prep_note,
        }))
        : [newRow()],
      steps: r.recipe_steps.length ? r.recipe_steps.map(s => s.body) : [''],
    })
  }).catch(e => { error.value = errorMessage(e) }).finally(() => { loading.value = false })
}

const img = computed(() => coverUrl(form.cover_path))
const tagSuggestions = computed(() =>
  [...new Set([...SUGGESTED_TAGS, ...rs.recipes.flatMap(r => r.tags)])].filter(t => !form.tags.includes(t)))

function addTag(t: string) {
  const v = t.trim()
  if (v && !form.tags.includes(v)) form.tags.push(v)
  tagInput.value = ''
}
function move<T>(list: T[], i: number, d: -1 | 1) {
  const j = i + d
  if (j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j]!, list[i]!]
}

async function onCover(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !hh.household) return
  uploading.value = true; error.value = ''
  try {
    form.cover_path = await uploadCover(hh.household.id, await compressImage(file))
  } catch (err) { error.value = '照片上傳失敗：' + errorMessage(err) } finally { uploading.value = false }
}

async function save() {
  error.value = ''
  if (!form.title.trim()) { error.value = '請填菜名'; return }
  const bad = form.ingredients.find(r => r.name.trim() && r.quantity.trim() && parseQuantity(r.quantity) == null)
  if (bad) { error.value = `「${bad.name}」的數量看不懂，請填數字，例如 150、0.5 或 1/3；不確定就留空、單位填「適量」`; return }
  busy.value = true
  try {
    const id = await saveRecipe({
      id: editId ?? undefined,
      household_id: hh.household!.id,
      title: form.title.trim(),
      description: form.description.trim(),
      servings: Math.max(1, Number(form.servings) || 1),
      min_age_months: form.min_age_months === '' ? null : Number(form.min_age_months),
      source_url: form.source_url.trim(),
      source_credit: form.source_credit.trim(),
      tags: form.tags,
      cover_path: form.cover_path,
      ingredients: form.ingredients.filter(r => r.name.trim()).map(r => ({
        name: r.name.trim(), quantity: parseQuantity(r.quantity), unit: r.unit.trim(), prep_note: r.prep_note.trim(),
      })),
      steps: form.steps.map(s => s.trim()).filter(Boolean),
    })
    await rs.load()
    await router.replace(`/recipes/${id}`)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

async function remove() {
  try {
    await softDeleteRecipe(editId!)
    await rs.load()
    await router.replace('/recipes')
  } catch (e) { error.value = errorMessage(e) }
}
</script>

<template>
  <AppHeader />
  <RouterLink :to="editId ? `/recipes/${editId}` : '/recipes'" class="btn-link">‹ 取消</RouterLink>
  <h1 class="mt-1 text-2xl font-bold">{{ editId ? '編輯食譜' : '新增食譜' }}</h1>
  <p v-if="loading" class="mt-4 text-muted">讀取中…</p>

  <form v-else @submit.prevent="save">
    <section class="card">
      <label class="field" for="r-title">菜名</label>
      <input id="r-title" v-model="form.title" class="input" maxlength="60" required>

      <span class="field">封面照片</span>
      <div class="flex items-center gap-3">
        <div class="size-20 shrink-0 overflow-hidden rounded-xl bg-soft">
          <img v-if="img" :src="img" alt="封面照片" class="size-full object-cover">
        </div>
        <label class="btn-ghost cursor-pointer px-4 py-2 text-sm">
          {{ uploading ? '上傳中…' : form.cover_path ? '換一張' : '選擇照片' }}
          <input type="file" accept="image/*" class="sr-only" :disabled="uploading" @change="onCover">
        </label>
        <button v-if="form.cover_path" type="button" class="btn-link" @click="form.cover_path = null">移除</button>
      </div>

      <div class="grid grid-cols-2 gap-2.5">
        <div>
          <label class="field" for="r-servings">做出幾份</label>
          <input id="r-servings" v-model.number="form.servings" class="input" type="number" min="1" max="50" inputmode="numeric">
        </div>
        <div>
          <label class="field" for="r-age">幾個月以上（選填）</label>
          <input id="r-age" v-model="form.min_age_months" class="input" type="number" min="0" max="72" inputmode="numeric">
        </div>
      </div>

      <label class="field" for="r-desc">說明（選填）</label>
      <textarea id="r-desc" v-model="form.description" class="input" rows="2"></textarea>

      <span class="field">標籤</span>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="t in form.tags" :key="t" type="button" class="rounded-full bg-lemon px-3 py-1 text-sm font-bold"
          :aria-label="`移除標籤 ${t}`" @click="form.tags = form.tags.filter(x => x !== t)"
        >
          {{ t }} ✕
        </button>
        <button
          v-for="t in tagSuggestions" :key="t" type="button" class="rounded-full border border-line bg-white px-3 py-1 text-sm"
          @click="addTag(t)"
        >
          ＋{{ t }}
        </button>
      </div>
      <div class="mt-1.5 flex gap-2">
        <input
          v-model="tagInput" class="input py-1.5 text-sm" maxlength="12" aria-label="自訂標籤" placeholder="自訂標籤"
          @keydown.enter.prevent="addTag(tagInput)"
        >
        <button type="button" class="btn-ghost shrink-0 px-4 py-1.5 text-sm" :disabled="!tagInput.trim()" @click="addTag(tagInput)">加入</button>
      </div>

      <label class="field" for="r-credit">來源出處（選填）</label>
      <input id="r-credit" v-model="form.source_credit" class="input" maxlength="100">
      <label class="field" for="r-url">來源連結（選填）</label>
      <input id="r-url" v-model="form.source_url" class="input" type="url" inputmode="url">
    </section>

    <section class="card">
      <h2 class="text-lg font-bold">食材</h2>
      <p class="text-xs text-muted">數量可以填 150、0.5 或 1/3；不確定就留空、單位選「適量」。</p>
      <datalist id="ingredient-list">
        <option v-for="i in rs.ingredients" :key="i.id" :value="i.name" />
      </datalist>
      <datalist id="unit-list">
        <option v-for="u in COMMON_UNITS" :key="u" :value="u" />
      </datalist>
      <div v-for="(r, i) in form.ingredients" :key="r.key" class="border-b border-dashed border-line py-2.5 last:border-0">
        <div class="flex gap-2">
          <input v-model="r.name" class="input min-w-0 flex-[3]" list="ingredient-list" maxlength="30" :aria-label="`食材 ${i + 1}`" placeholder="食材">
          <input v-model="r.quantity" class="input min-w-0 flex-[2]" inputmode="decimal" :aria-label="`食材 ${i + 1} 數量`" placeholder="數量">
          <input v-model="r.unit" class="input min-w-0 flex-[2]" list="unit-list" maxlength="10" :aria-label="`食材 ${i + 1} 單位`" placeholder="單位">
        </div>
        <div class="mt-1.5 flex items-center gap-1">
          <input v-model="r.prep_note" class="input py-1.5 text-sm" maxlength="40" :aria-label="`食材 ${i + 1} 處理方式`" placeholder="處理方式（選填，例如切小丁）">
          <button type="button" class="px-2 text-muted" :aria-label="`食材 ${i + 1} 上移`" :disabled="i === 0" @click="move(form.ingredients, i, -1)">↑</button>
          <button type="button" class="px-2 text-muted" :aria-label="`食材 ${i + 1} 下移`" :disabled="i === form.ingredients.length - 1" @click="move(form.ingredients, i, 1)">↓</button>
          <button type="button" class="px-2 text-bad" :aria-label="`刪除食材 ${i + 1}`" @click="form.ingredients.splice(i, 1)">✕</button>
        </div>
      </div>
      <button type="button" class="btn-ghost mt-2 w-full" @click="form.ingredients.push(newRow())">＋ 加一項食材</button>
    </section>

    <section class="card">
      <h2 class="text-lg font-bold">步驟</h2>
      <div v-for="(_, i) in form.steps" :key="i" class="flex items-start gap-1 py-1.5">
        <span class="w-6 pt-2.5 text-right text-muted">{{ i + 1 }}.</span>
        <textarea v-model="form.steps[i]" class="input flex-1" rows="2" :aria-label="`步驟 ${i + 1}`"></textarea>
        <div class="flex flex-col">
          <button type="button" class="px-2 text-muted" :aria-label="`步驟 ${i + 1} 上移`" :disabled="i === 0" @click="move(form.steps, i, -1)">↑</button>
          <button type="button" class="px-2 text-muted" :aria-label="`步驟 ${i + 1} 下移`" :disabled="i === form.steps.length - 1" @click="move(form.steps, i, 1)">↓</button>
          <button type="button" class="px-2 text-bad" :aria-label="`刪除步驟 ${i + 1}`" @click="form.steps.splice(i, 1)">✕</button>
        </div>
      </div>
      <button type="button" class="btn-ghost mt-2 w-full" @click="form.steps.push('')">＋ 加一個步驟</button>
    </section>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button type="submit" class="btn-primary mt-2 w-full" :disabled="busy || uploading">{{ busy ? '儲存中…' : '儲存食譜' }}</button>

    <section v-if="editId" class="card mt-6">
      <button v-if="!confirmDelete" type="button" class="btn-ghost w-full text-bad" @click="confirmDelete = true">刪除這道食譜</button>
      <div v-else>
        <p>確定刪除？已經記錄過的用餐紀錄會保留。</p>
        <div class="mt-2 flex gap-2">
          <button type="button" class="btn flex-1 bg-bad text-white" @click="remove">刪除</button>
          <button type="button" class="btn-ghost" @click="confirmDelete = false">取消</button>
        </div>
      </div>
    </section>
  </form>
</template>
