<script setup lang="ts" generic="T extends string">
// 單選按鈕群組；allowEmpty 時再點一次已選的會取消選擇。
// colors：每個選項的代表色（未選時顯示小圓點，選取時整顆填色），用顏色＋文字區分，不靠表情符號
const props = defineProps<{
  options: readonly T[]; labels: Record<T, string>; label: string; allowEmpty?: boolean
  colors?: Partial<Record<T, string>>
}>()
const model = defineModel<T | null>({ required: true })

function pick(v: T) {
  model.value = props.allowEmpty && model.value === v ? null : v
}
const selectedStyle = (o: T) => {
  const c = props.colors?.[o]
  return model.value === o && c ? { backgroundColor: c, borderColor: c, color: '#fff' } : undefined
}
</script>

<template>
  <div class="my-1.5 flex flex-wrap gap-2" role="radiogroup" :aria-label="label">
    <button
      v-for="o in options" :key="o" type="button" role="radio" :aria-checked="model === o"
      :class="['inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[15px]',
               model === o ? 'border-lemon bg-lemon font-bold' : 'border-line bg-white']"
      :style="selectedStyle(o)"
      @click="pick(o)"
    >
      <span v-if="colors?.[o] && model !== o" class="size-2.5 rounded-full" :style="{ backgroundColor: colors[o] }" aria-hidden="true"></span>
      {{ labels[o] }}
    </button>
  </div>
</template>
