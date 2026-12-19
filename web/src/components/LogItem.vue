<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { MealLog } from '@/domain/logs'
import { amountLabel, mealLabel, reactionLabel } from '@/i18n/zh-TW'

defineProps<{ log: MealLog }>()
const tagClass = { love: 'bg-good', ok: 'bg-[#d9a441]', refuse: 'bg-bad' } as const
</script>

<template>
  <RouterLink :to="`/logs/${log.id}`" class="block border-b border-dashed border-line py-3 last:border-0">
    <div class="flex items-center gap-2">
      <b class="text-[17px]">{{ log.dish_name }}</b>
      <span v-if="log.reaction" :class="['rounded-full px-2.5 text-[13px] font-bold text-white', tagClass[log.reaction as keyof typeof tagClass]]">
        {{ reactionLabel[log.reaction as keyof typeof reactionLabel] }}
      </span>
      <span class="ml-auto text-muted" aria-hidden="true">›</span>
    </div>
    <div class="text-sm text-muted">
      {{ log.date }}<template v-if="log.meal">・{{ mealLabel[log.meal as keyof typeof mealLabel] }}</template><template v-if="log.amount">｜吃了{{ amountLabel[log.amount as keyof typeof amountLabel] }}</template>
    </div>
    <p v-if="log.note" class="whitespace-pre-line text-sm text-muted">📝 {{ log.note }}</p>
  </RouterLink>
</template>
