<script setup lang="ts">
import { RouterView } from 'vue-router'
import PwaUpdate from './components/PwaUpdate.vue'
</script>

<template>
  <main class="mx-auto max-w-[680px] px-4 pb-12">
    <RouterView />
  </main>
  <PwaUpdate />
</template>
