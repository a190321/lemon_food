<script setup lang="ts" generic="T extends string">
// 單選按鈕群組；allowEmpty 時再點一次已選的會取消選擇
const props = defineProps<{ options: readonly T[]; labels: Record<T, string>; label: string; allowEmpty?: boolean }>()
const model = defineModel<T | null>({ required: true })

function pick(v: T) {
  model.value = props.allowEmpty && model.value === v ? null : v
}
</script>

<template>
  <div class="my-1.5 flex flex-wrap gap-2" role="radiogroup" :aria-label="label">
    <button
      v-for="o in options" :key="o" type="button" role="radio" :aria-checked="model === o"
      :class="['rounded-full border px-3.5 py-1.5 text-[15px]', model === o ? 'border-lemon bg-lemon font-bold' : 'border-line bg-white']"
      @click="pick(o)"
    >
      {{ labels[o] }}
    </button>
  </div>
</template>
