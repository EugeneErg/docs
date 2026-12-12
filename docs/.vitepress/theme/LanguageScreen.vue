<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useLanguages } from '../live/choose'
import { remember } from '../live/language'
import LanguageList from './LanguageList.vue'

// The language menu of the small screens' nav, in place of the theme's own (VPNavScreenTranslations).
const { label } = useLanguages()
const open = ref(false)

onMounted(remember)
</script>

<template>
  <div class="LanguageScreen" :class="{ open }">
    <button type="button" class="title" :aria-expanded="open" @click="open = !open">
      <span class="vpi-languages icon" />
      {{ label }}
      <span class="vpi-chevron-down icon chevron" />
    </button>
    <LanguageList v-if="open" class="list" @chosen="open = false" />
  </div>
</template>

<style scoped>
.LanguageScreen {
  margin-top: 24px;
}

.title {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  font-size: 14px;
  font-weight: 500;
  line-height: 24px;
  color: var(--vp-c-text-1);
}

.icon {
  font-size: 16px;
}

.chevron {
  margin-left: auto;
}

.list {
  margin: 8px -12px 0;
}
</style>
