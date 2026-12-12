import { ref, watch } from 'vue'

// the languages the free Google endpoint translates into, as its codes
export const codes = [
  'af', 'sq', 'am', 'ar', 'hy', 'as', 'ay', 'az', 'bm', 'eu', 'be', 'bn', 'bho', 'bs', 'bg', 'ca', 'ceb', 'ny', 'zh-CN',
  'zh-TW', 'co', 'hr', 'cs', 'da', 'dv', 'doi', 'nl', 'eo', 'et', 'ee', 'tl', 'fi', 'fr', 'fy', 'gl', 'ka', 'de', 'el',
  'gn', 'gu', 'ht', 'ha', 'haw', 'iw', 'hi', 'hmn', 'hu', 'is', 'ig', 'ilo', 'id', 'ga', 'it', 'ja', 'jw', 'kn', 'kk',
  'km', 'rw', 'gom', 'ko', 'kri', 'ku', 'ckb', 'ky', 'lo', 'la', 'lv', 'ln', 'lt', 'lg', 'lb', 'mk', 'mai', 'mg', 'ms',
  'ml', 'mt', 'mi', 'mr', 'mni-Mtei', 'lus', 'mn', 'my', 'ne', 'no', 'or', 'om', 'ps', 'fa', 'pl', 'pt', 'pa', 'qu',
  'ro', 'ru', 'sm', 'sa', 'gd', 'nso', 'sr', 'st', 'sn', 'sd', 'si', 'sk', 'sl', 'so', 'es', 'su', 'sw', 'sv', 'tg',
  'ta', 'tt', 'te', 'th', 'ti', 'ts', 'tr', 'tk', 'ak', 'uk', 'ur', 'ug', 'uz', 'vi', 'cy', 'xh', 'yi', 'yo', 'zu',
]

// the name of a language in the visitor's own language, or its code
export function name(code: string): string {
  try {
    const display = new Intl.DisplayNames([typeof navigator === 'undefined' ? 'en' : navigator.language], { type: 'language' })

    return display.of(code.replace(/^iw$/, 'he').replace(/^jw$/, 'jv')) ?? code
  } catch {
    return code
  }
}

// the name of a language in that language, as the menu lists the languages the site is translated into
export function own(code: string): string {
  try {
    const text = new Intl.DisplayNames([code.replace(/^iw$/, 'he').replace(/^jw$/, 'jv')], { type: 'language' }).of(code.replace(/^iw$/, 'he').replace(/^jw$/, 'jv')) ?? code

    return text.charAt(0).toLocaleUpperCase(code) + text.slice(1)
  } catch {
    return code
  }
}

const key = 'eugeneerg-docs.language'
const recentKey = 'eugeneerg-docs.languages'

function read(name: string): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(name)
  } catch {
    return null
  }
}

function write(name: string, value: string | null): void {
  try {
    value === null ? localStorage.removeItem(name) : localStorage.setItem(name, value)
  } catch {
    // a browser that keeps nothing: the choice lasts for the visit
  }
}

// the language the visitor chose for the pages without a translation of their own; null for English
export const language = ref<string | null>(null)

// the languages this browser has had pages translated into, the last chosen first
export const recent = ref<string[]>([])

let remembered = false

export function remember(): void {
  if (remembered) {
    return
  }

  remembered = true
  language.value = read(key)

  try {
    const list: unknown = JSON.parse(read(recentKey) ?? '[]')
    recent.value = Array.isArray(list) ? list.filter((code): code is string => typeof code === 'string') : []
  } catch {
    recent.value = []
  }

  watch(language, (code) => {
    write(key, code)

    if (code !== null) {
      recent.value = [code, ...recent.value.filter((other) => other !== code)]
      write(recentKey, JSON.stringify(recent.value))
    }
  }, { immediate: true })
}
