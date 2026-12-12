import { computed } from 'vue'
import { useData, useRouter, withBase } from 'vitepress'
import { codes, language, name, own, recent } from './language'

export type Entry = { code: string, label: string, current: boolean }

export type MenuWords = Record<'ready' | 'browser' | 'other' | 'placeholder' | 'translate', string>

// One language menu for both kinds of translation: the languages the site is translated into open their pages,
// any other is translated in the visitor's browser (LiveTranslation) and stays in the menu afterwards.
export function useLanguages() {
  const { site, page, localeIndex, theme } = useData()
  const router = useRouter()

  // the language the visitor reads the site in now
  const current = computed(() => localeIndex.value !== 'root' ? localeIndex.value : language.value ?? 'en')
  const label = computed(() => localeIndex.value === 'root' && language.value !== null ? own(language.value) : site.value.locales[localeIndex.value]?.label ?? 'English')
  const ready = computed<Entry[]>(() => Object.entries(site.value.locales).map(([key, locale]) => {
    const code = key === 'root' ? 'en' : key

    return { code, label: locale.label ?? code, current: code === current.value }
  }))
  const browser = computed<Entry[]>(() => recent.value
    .filter((code) => !ready.value.some((entry) => entry.code === code))
    .map((code) => ({ code, label: own(code), current: code === current.value })))
  const options = computed(() => codes.map((code) => ({ code, label: `${name(code)} (${code})` })))
  const words = computed<MenuWords>(() => ({
    ready: 'Translated',
    browser: 'Translated in your browser',
    other: 'Another language',
    placeholder: 'Name or code of a language',
    translate: 'Translate',
    ...(theme.value.languageMenu as Partial<MenuWords> | undefined),
  }))

  // a language by its code, its name in the visitor's language or in its own; null when there is none
  function find(query: string): string | null {
    const wanted = query.trim().toLowerCase()
    const all = ['en', ...codes]
    const found = all.find((code) => [code, `${name(code)} (${code})`, name(code), own(code)].some((text) => text.toLowerCase() === wanted))

    return found ?? (/^[a-z]{2,3}(-[a-z0-9]+)?$/i.test(wanted) ? wanted : null)
  }

  function go(code: string): void {
    // the page itself, whatever language it is shown in now
    const prefix = localeIndex.value === 'root' ? '' : `${localeIndex.value}/`
    const path = page.value.relativePath.replace(prefix, '').replace(/(index)?\.md$/, '')

    if (code === 'en' || code in site.value.locales) {
      language.value = null
      router.go(withBase(code === 'en' ? `/${path}` : `/${code}/${path}`))
    } else {
      language.value = code

      if (localeIndex.value !== 'root') {
        router.go(withBase('/' + path))
      }
    }
  }

  return { label, ready, browser, options, words, find, go }
}
