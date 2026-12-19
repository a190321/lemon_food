import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useHouseholdStore } from './household'
import { listAvoids, listIngredients, listRecipes, type BabyAvoid, type Ingredient, type RecipeSummary } from '@/lib/recipes'

/** 家庭的食譜清單、食材字典、寶寶避開的食材（多個頁面共用的快取） */
export const useRecipesStore = defineStore('recipes', () => {
  const recipes = ref<RecipeSummary[]>([])
  const ingredients = ref<Ingredient[]>([])
  const avoids = ref<BabyAvoid[]>([])
  const loaded = ref(false)

  const avoidsByBaby = computed(() => {
    const m = new Map<string, BabyAvoid[]>()
    for (const a of avoids.value) m.set(a.baby_id, [...(m.get(a.baby_id) ?? []), a])
    return m
  })

  async function load() {
    const hh = useHouseholdStore()
    if (!hh.household) return
    const [r, i, a] = await Promise.all([
      listRecipes(hh.household.id), listIngredients(), listAvoids(hh.babies.map(b => b.id)),
    ])
    recipes.value = r; ingredients.value = i; avoids.value = a; loaded.value = true
  }
  async function ensureLoaded() { if (!loaded.value) await load() }
  function reset() { recipes.value = []; ingredients.value = []; avoids.value = []; loaded.value = false }

  return { recipes, ingredients, avoids, avoidsByBaby, loaded, load, ensureLoaded, reset }
})
