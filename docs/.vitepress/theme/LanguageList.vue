<script setup lang="ts">
import { ref, useId } from 'vue'
import { useLanguages, type Entry } from '../live/choose'

// The languages of the menu: the translations of the site, those translated in this browser before, and a field for
// any other language Google knows.
const emit = defineEmits<{ chosen: [] }>()
const { ready, browser, options, words, find, go } = useLanguages()
const query = ref('')
const id = useId()

function choose(code: string): void {
  go(code)
  query.value = ''
  emit('chosen')
}

function submit(): void {
  const code = find(query.value)

  if (code !== null) {
    choose(code)
  }
}

const groups = (): { title: string, entries: Entry[] }[] => [
  { title: words.value.ready, entries: ready.value },
  { title: words.value.browser, entries: browser.value },
].filter((group) => group.entries.length > 0)
</script>

<template>
  <div class="language-list">
    <section v-for="group in groups()" :key="group.title" class="group">
      <p class="title">{{ group.title }}</p>
      <button
        v-for="entry in group.entries"
        :key="entry.code"
        type="button"
        class="entry"
        :class="{ current: entry.current }"
        :lang="entry.code"
        :aria-current="entry.current ? 'true' : undefined"
        @click="choose(entry.code)"
      >
        {{ entry.label }}
      </button>
    </section>
    <form class="group other" @submit.prevent="submit">
      <label class="title" :for="`${id}-input`">{{ words.other }}</label>
      <div class="field">
        <input :id="`${id}-input`" v-model="query" :list="`${id}-list`" :placeholder="words.placeholder" autocomplete="off">
        <button type="submit">{{ words.translate }}</button>
      </div>
      <datalist :id="`${id}-list`">
        <option v-for="option in options" :key="option.code" :value="option.label" />
      </datalist>
    </form>
  </div>
</template>

<style scoped>
.group + .group {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--vp-c-divider);
}

.title {
  display: block;
  padding: 0 12px;
  line-height: 32px;
  font-size: 12px;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.entry {
  display: block;
  width: 100%;
  padding: 0 12px;
  border-radius: 6px;
  line-height: 32px;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  color: var(--vp-c-text-1);
  white-space: nowrap;
}

.entry:hover {
  background: var(--vp-c-default-soft);
  color: var(--vp-c-brand-1);
}

.entry.current {
  color: var(--vp-c-brand-1);
}

.field {
  display: flex;
  gap: 6px;
  padding: 0 12px 4px;
}

.field input {
  flex: 1;
  min-width: 0;
  padding: 4px 8px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  font-size: 13px;
}

.field button {
  padding: 4px 10px;
  border-radius: 6px;
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white);
  font-size: 13px;
  font-weight: 500;
}
</style>
