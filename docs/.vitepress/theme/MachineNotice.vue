<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

// set by the translator on a page with a text a provider translated: it is fuzzy in the page's catalog until a
// person checks it
const { frontmatter, theme, page, localeIndex } = useData()

const shown = computed(() => frontmatter.value.machineTranslated === true && localeIndex.value !== 'root')
const original = computed(() => withBase('/' + page.value.relativePath.replace(/^[^/]+\//, '').replace(/(index)?\.md$/, '')))
const catalog = computed(() => `https://github.com/EugeneErg/docs/edit/main/i18n/${page.value.relativePath.replace(/\.md$/, '.po')}`)
</script>

<template>
  <div v-if="shown" class="machine-notice">
    {{ theme.machine.notice }}
    <a :href="original">{{ theme.machine.original }}</a> ·
    <a :href="catalog" target="_blank" rel="noreferrer">{{ theme.machine.correct }}</a>
  </div>
</template>

<style scoped>
.machine-notice {
  margin: 0 0 24px;
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--vp-c-warning-soft);
  font-size: 14px;
  line-height: 1.6;
}

.machine-notice a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}

.vp-hero-before .machine-notice,
.VPHome .machine-notice {
  margin: 16px auto 0;
  max-width: 1152px;
}
</style>
