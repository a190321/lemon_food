<script setup lang="ts" generic="T extends string">
// 單選群組；allowEmpty 時再點一次已選的會取消選擇。
// 一般選項：選到的用螢光筆畫一槓。
// 有 colors 時（反應）改成印章：每個選項一個顏色的圓章，選到的顏色變深、微微傾斜。
const props = defineProps<{
  options: readonly T[]; labels: Record<T, string>; label: string; allowEmpty?: boolean
  colors?: Partial<Record<T, string>>
  /** 印章大小：sm 用在篩選列 */
  size?: 'sm'
}>()
const model = defineModel<T | null>({ required: true })

function pick(v: T) {
  model.value = props.allowEmpty && model.value === v ? null : v
}
const stampStyle = (o: T) => {
  const c = props.colors?.[o]
  const on = model.value === o
  return {
    color: c, borderColor: c,
    opacity: on ? 1 : 0.4,
    transform: on ? 'rotate(-8deg)' : undefined,
    boxShadow: on ? `inset 0 0 0 3px var(--color-bg), inset 0 0 0 4.5px ${c}` : undefined,
  }
}
</script>

<template>
  <div v-if="colors" :class="['my-1.5 flex', size === 'sm' ? 'gap-2' : 'gap-3']" role="radiogroup" :aria-label="label">
    <button
      v-for="o in options" :key="o" type="button" role="radio" :aria-checked="model === o"
      :class="['flex shrink-0 items-center justify-center rounded-full border-2 font-hand font-bold transition',
               size === 'sm' ? 'size-11 text-[13px]' : 'size-14 text-[15px]']"
      :style="stampStyle(o)"
      @click="pick(o)"
    >
      {{ labels[o] }}
    </button>
  </div>
  <div v-else class="my-1 flex flex-wrap gap-x-3 gap-y-1" role="radiogroup" :aria-label="label">
    <button
      v-for="o in options" :key="o" type="button" role="radio" :aria-checked="model === o"
      :class="['px-1.5 py-1 font-hand text-base', model === o ? 'marker font-bold' : 'text-ink/80']"
      @click="pick(o)"
    >
      {{ labels[o] }}
    </button>
  </div>
</template>
