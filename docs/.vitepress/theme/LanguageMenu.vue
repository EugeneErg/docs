<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useData } from 'vitepress'
import { useLanguages } from '../live/choose'
import { remember } from '../live/language'
import LanguageList from './LanguageList.vue'

// The language menu of the nav bar, in place of the theme's own (VPNavBarTranslations): one place for the
// translations of the site and for any other language, translated in the browser.
const { theme } = useData()
const { label } = useLanguages()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

function outside(event: MouseEvent): void {
  if (root.value !== null && !root.value.contains(event.target as Node)) {
    open.value = false
  }
}

onMounted(() => {
  remember()
  document.addEventListener('click', outside)
})
onBeforeUnmount(() => document.removeEventListener('click', outside))
</script>

<template>
  <div ref="root" class="LanguageMenu" @keydown.esc="open = false">
    <button
      type="button"
      class="button"
      :aria-label="theme.langMenuLabel || 'Change language'"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span class="vpi-languages icon" />
      <span class="text">{{ label }}</span>
      <span class="vpi-chevron-down icon chevron" />
    </button>
    <div v-show="open" class="panel">
      <LanguageList @chosen="open = false" />
    </div>
  </div>
</template>

<style scoped>
.LanguageMenu {
  position: relative;
  display: none;
  align-items: center;
}

@media (min-width: 768px) {
  .LanguageMenu {
    display: flex;
  }
}

.button {
  display: flex;
  align-items: center;
  gap: 4px;
  height: var(--vp-nav-height);
  padding: 0 12px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-1);
}

.button:hover {
  color: var(--vp-c-text-2);
}

.icon {
  font-size: 16px;
}

.chevron {
  font-size: 14px;
}

.panel {
  position: absolute;
  top: calc(var(--vp-nav-height) / 2 + 20px);
  right: 0;
  z-index: 100;
  width: 320px;
  max-height: calc(100vh - var(--vp-nav-height));
  overflow-y: auto;
  padding: 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-elv);
  box-shadow: var(--vp-shadow-3);
}
</style>
