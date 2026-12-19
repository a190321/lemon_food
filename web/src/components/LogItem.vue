<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { MealLog } from '@/domain/logs'
import { amountLabel, mealLabel, reactionColor, reactionLabel } from '@/i18n/zh-TW'

const props = defineProps<{ log: MealLog }>()
const reaction = props.log.reaction as keyof typeof reactionColor | null
const [, m, d] = props.log.date.split('-')
</script>

<template>
  <!-- 像日記條目：左邊日期、中間菜名、右邊反應印章 -->
  <RouterLink :to="`/logs/${log.id}`" class="grid grid-cols-[3.5rem_1fr_auto] items-start gap-x-3 border-b border-line py-3 last:border-0">
    <div class="num text-sm leading-tight text-muted">
      <b class="block text-[17px] text-ink">{{ Number(m) }}/{{ Number(d) }}</b>
      <span class="font-sans text-xs">{{ log.meal ? mealLabel[log.meal as keyof typeof mealLabel] : '' }}</span>
    </div>
    <div class="min-w-0">
      <b class="block text-base font-medium">{{ log.dish_name }}</b>
      <div class="text-xs text-muted">
        <template v-if="log.amount">吃了{{ amountLabel[log.amount as keyof typeof amountLabel] }}</template>
        <template v-if="log.amount && log.note">・</template>
        <span class="whitespace-pre-line">{{ log.note }}</span>
      </div>
    </div>
    <span
      v-if="reaction"
      class="flex size-10 -rotate-[10deg] items-center justify-center rounded-full border-[1.8px] font-hand text-xs font-bold"
      :style="{ color: reactionColor[reaction], borderColor: reactionColor[reaction] }"
    >
      {{ reactionLabel[reaction] }}
    </span>
  </RouterLink>
</template>
