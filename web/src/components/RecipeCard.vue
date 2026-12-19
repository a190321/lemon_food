<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { coverUrl, type RecipeSummary } from '@/lib/recipes'
import { useHouseholdStore } from '@/stores/household'
import { useRecipesStore } from '@/stores/recipes'
import { ageStatus, checkAvoid } from '@/domain/recipes'

const props = defineProps<{ recipe: RecipeSummary }>()
const hh = useHouseholdStore()
const rs = useRecipesStore()
const baby = computed(() => hh.currentBaby)
const avoid = computed(() => checkAvoid(props.recipe.ingredient_ids, rs.avoidsByBaby.get(baby.value?.id ?? '') ?? []))
const age = computed(() => ageStatus(props.recipe.min_age_months, baby.value?.birth_date ?? null))
const img = computed(() => coverUrl(props.recipe.cover_path))
</script>

<template>
  <RouterLink :to="`/recipes/${recipe.id}`" class="flex gap-3 border-b border-dashed border-line py-3 last:border-0">
    <div class="size-16 shrink-0 overflow-hidden rounded-[3px] border-[1.5px] border-line bg-soft/60">
      <img v-if="img" :src="img" alt="" class="size-full object-cover" loading="lazy">
      <div v-else class="flex size-full items-center justify-center font-hand text-2xl text-muted" aria-hidden="true">{{ recipe.title.slice(0, 1) }}</div>
    </div>
    <div class="min-w-0 flex-1">
      <b class="block truncate text-[17px] font-medium">{{ recipe.title }}</b>
      <div class="mt-0.5 flex flex-wrap gap-1 text-xs">
        <span v-if="avoid.allergy.length" class="tag border-bad font-bold text-bad">⚠ 含過敏食材：{{ avoid.allergy.join('、') }}</span>
        <span v-if="avoid.avoid.length" class="tag border-ok text-ink">含避開食材：{{ avoid.avoid.join('、') }}</span>
        <span v-if="recipe.min_age_months != null" :class="['tag', age === 'too-young' ? 'line-through' : 'text-ink']">
          {{ recipe.min_age_months }} 個月以上{{ age === 'too-young' ? '（月齡未到）' : '' }}
        </span>
        <span v-for="t in recipe.tags" :key="t" class="tag">{{ t }}</span>
      </div>
    </div>
  </RouterLink>
</template>
