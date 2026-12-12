<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'
import { load } from '../live/engine'
import { language, name } from '../live/language'
import { html, split, values } from '../live/render'

// A page in a language the site has no translation for, translated in the visitor's browser by the translator
// of the site itself — PHP compiled to WebAssembly — when they chose one with the language button.
const { page, localeIndex, frontmatter, site } = useData()
const route = useRoute()
const state = ref<'idle' | 'runtime' | 'translating' | 'done' | 'failed'>('idle')
const content = ref('')
const failure = ref('')
const active = computed(() => localeIndex.value === 'root' && language.value !== null && language.value !== 'en' && !(language.value in site.value.locales))
// the issue form of the workflow "Add a language", filled in with the language
const request = computed(() => 'https://github.com/EugeneErg/docs/issues/new?' + new URLSearchParams({
  template: 'language.yml',
  title: `Add a language: ${language.value ?? ''}`,
  language: language.value ?? '',
}).toString())
// the texts of the home page as VitePress showed them, given back when the original is shown again
let shown: Map<Element, string> | null = null

function hash(text: string): string {
  let value = 2166136261

  for (let index = 0; index < text.length; index++) {
    value = Math.imul(value ^ text.charCodeAt(index), 16777619)
  }

  return (value >>> 0).toString(36) + text.length
}

function cached(key: string, source: string): string | null {
  try {
    const entry = JSON.parse(localStorage.getItem(key) ?? 'null') as { source: string, page: string } | null

    return entry !== null && entry.source === hash(source) ? entry.page : null
  } catch {
    return null
  }
}

function cache(key: string, source: string, translated: string): void {
  try {
    localStorage.setItem(key, JSON.stringify({ source: hash(source), page: translated }))
  } catch {
    // no room: the next visit translates the page again, from the memory of translations
  }
}

function original(): void {
  content.value = ''
  document.documentElement.classList.remove('live-translated')

  for (const [element, text] of shown ?? []) {
    element.textContent = text
  }

  shown = null
}

// the hero and the features of the home page, in the order of its front matter
function home(translated: string): void {
  const { frontmatter: matter } = split(translated)
  const texts = values(matter, 'text')
  const set = (selector: string, words: string[]) => document.querySelectorAll(selector).forEach((element, index) => {
    if (words[index] !== undefined) {
      shown ??= new Map()
      shown.has(element) || shown.set(element, element.textContent ?? '')
      element.textContent = words[index]
    }
  })

  set('.VPHero .text', texts.slice(0, 1))
  set('.VPHero .tagline', values(matter, 'tagline'))
  set('.VPHero .actions .VPButton', texts.slice(1))
  set('.VPFeature .title', values(matter, 'title'))
  set('.VPFeature .details', values(matter, 'details'))
}

async function run(): Promise<void> {
  original()

  if (!active.value || language.value === null) {
    state.value = 'idle'

    return
  }

  const code = language.value
  const path = page.value.relativePath
  const key = `eugeneerg-docs.page:${code}:${path}`

  try {
    const source = await (await fetch(withBase('/sources/' + path))).text()
    let translated = cached(key, source)

    if (translated === null) {
      const engine = await load((step) => (state.value = step))
      state.value = 'translating'
      translated = await engine.translate(source, code, path)
      cache(key, source, translated)
    }

    if (language.value !== code || page.value.relativePath !== path) {
      return
    }

    await nextTick()

    if (frontmatter.value.layout === 'home') {
      home(translated)
    } else {
      const highlighted = [...document.querySelectorAll('.VPDoc main .vp-doc div[class*="language-"]')].map((element) => element.outerHTML)
      content.value = html(split(translated).body, highlighted)
      document.documentElement.classList.add('live-translated')
    }

    state.value = 'done'
  } catch (error) {
    failure.value = error instanceof Error ? error.message : String(error)
    state.value = 'failed'
  }
}

onMounted(() => watch([() => route.path, language], run, { immediate: true }))
</script>

<template>
  <div v-if="active && state !== 'idle'" class="live-notice">
    <template v-if="state === 'runtime'">
      Loading the translator of this site — PHP compiled to WebAssembly, about 20 MB the first time…
    </template>
    <template v-else-if="state === 'translating'">
      Translating the page into {{ name(language ?? '') }} in your browser…
    </template>
    <template v-else-if="state === 'done'">
      Translated into {{ name(language ?? '') }} in your browser by the PHP translator of this site, compiled to
      WebAssembly, with the free Google endpoint: a machine translation, not checked by a person.
      <a href="#" @click.prevent="language = null">Show the original</a> ·
      <a :href="request" target="_blank" rel="noopener">Ask for {{ name(language ?? '') }} on the site</a>
      — translated once for everyone, by a pull request
    </template>
    <template v-else>
      The page could not be translated: {{ failure }}
      <a href="#" @click.prevent="run">Try again</a>
    </template>
  </div>
  <div v-if="content" class="vp-doc live-doc" v-html="content" />
</template>

<style>
.live-translated .VPDoc main .vp-doc {
  display: none;
}

.live-notice {
  margin: 0 0 24px;
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--vp-c-tip-soft);
  font-size: 14px;
  line-height: 1.6;
}

.VPHome .live-notice {
  margin: 16px auto 0;
  max-width: 1152px;
}

.live-notice a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
</style>
