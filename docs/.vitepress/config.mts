import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type DefaultTheme, type LocaleSpecificConfig } from 'vitepress'
import { products, referenceOf, standards } from '../../scripts/products.mjs'

type Product = (typeof products)[number]

// the languages the site is translated into by bin/translate.php, with the ICU i18n translator itself
const languages: string[] = JSON.parse(readFileSync(new URL('../../i18n/languages.json', import.meta.url), 'utf8'))

// the words of the theme: locales/en.json is written by scripts/words.mjs from products.mjs, the other languages
// from their catalogs by bin/translate.php
type Words = {
  description: string
  nav: Record<'products' | 'map', string> & { standards?: string }
  sidebar: Record<'introduction' | 'why' | 'comparison' | 'gettingStarted' | 'practice' | 'recipes' | 'packages' | 'allPackages', string>
  products: Record<string, { tagline: string, groups: Record<string, string>, pages: Record<string, string> }>
  // absent in a language until its catalog has them
  standards?: Record<string, { pages: Record<string, string> }>
  relations: Record<string, string>
  summaries: Record<string, string>
  footer: Record<'license', string>
  machine: Record<'notice' | 'original' | 'correct', string>
  language: Record<'ready' | 'browser' | 'other' | 'placeholder' | 'translate', string>
  labels: Record<string, string>
}

// the words of a language: its file, or English until the first translation
function words(language: string): Words {
  for (const file of [language, 'en']) {
    try {
      return JSON.parse(readFileSync(new URL(`./locales/${file}.json`, import.meta.url), 'utf8'))
    } catch {
      continue
    }
  }

  throw new Error('docs/.vitepress/locales/en.json is missing: run `npm run words`')
}

const external = (link: string) => /^https?:/.test(link)

// The same skeleton for every product: see STRUCTURE.md. A link of a language leads to its pages.
function sidebar(product: Product, t: Words, prefix: string): DefaultTheme.SidebarItem[] {
  const page = (link: string) => (external(link) ? link : `${prefix}/${product.slug}/${link}`)
  const own = t.products[product.slug] ?? { groups: {}, pages: {} }
  const item = (entry: { link: string, text: string }) => ({ text: own.pages[entry.link] ?? entry.text, link: page(entry.link) })

  return [
    {
      text: t.sidebar.introduction,
      items: [
        { text: t.sidebar.why, link: page('why') },
        { text: t.sidebar.comparison, link: page('comparison') },
        { text: t.sidebar.gettingStarted, link: page('getting-started') },
      ],
    },
    ...product.guide.map((group) => ({
      text: own.groups[group.text] ?? group.text,
      items: group.items.map(item),
    })),
    {
      text: t.sidebar.practice,
      items: [
        { text: t.sidebar.recipes, link: page('recipes') },
        ...product.extras.map(item),
      ],
    },
    {
      text: t.sidebar.packages,
      collapsed: product.packages.length > 3,
      items: [
        { text: t.sidebar.allPackages, link: page('packages/') },
        ...product.packages.flatMap((group) =>
          group.packages.map((pkg) => {
            const reference = referenceOf(pkg)

            return {
              text: pkg.name.replace(/^eugene-?erg\//, ''),
              link: page(`packages/${pkg.slug}`),
              ...(reference.length > 0 && { collapsed: true, items: reference.map(({ slug, text }) => item({ link: `packages/${slug}`, text })) }),
            }
          }),
        ),
      ],
    },
  ]
}

// the theme of a language: its links lead to its pages
function theme(t: Words, prefix: string): DefaultTheme.Config & { machine: Words['machine'], languageMenu: Words['language'], relations: Words['relations'], summaries: Words['summaries'], guides: Record<string, Record<string, string>>, taglines: Record<string, string> } {
  return {
    nav: [
      {
        text: t.nav.products,
        items: products.map((product) => ({
          text: product.name,
          link: `${prefix}/${product.slug}/`,
          activeMatch: `^${prefix}/${product.slug}/`,
        })),
      },
      {
        text: t.nav.standards ?? 'Standards',
        items: standards.map((standard) => ({
          text: standard.name,
          link: `${prefix}/standards/${standard.slug}/`,
          activeMatch: `^${prefix}/standards/${standard.slug}/`,
        })),
      },
      { text: t.nav.map, link: `${prefix}/map` },
    ],
    sidebar: Object.fromEntries([
      ...products.map((product) => [`${prefix}/${product.slug}/`, sidebar(product, t, prefix)]),
      ...standards.map((standard) => [`${prefix}/standards/${standard.slug}/`, [{
        text: standard.name,
        items: standard.pages.map((page) => ({
          text: t.standards?.[standard.slug]?.pages[page.link || 'index'] ?? page.text,
          link: `${prefix}/standards/${standard.slug}/${page.link}`,
        })),
      }]]),
    ]),
    footer: { message: t.footer.license },
    // a page in a language is made from its catalog: that is what a person edits
    editLink: {
      text: t.labels.editLink,
      pattern: prefix === ''
        ? 'https://github.com/EugeneErg/docs/edit/main/docs/:path'
        : ({ filePath }) => `https://github.com/EugeneErg/docs/edit/main/i18n/${filePath.replace(/\.md$/, '.po')}`,
    },
    machine: t.machine,
    languageMenu: t.language,
    relations: t.relations,
    summaries: t.summaries,
    guides: Object.fromEntries(Object.entries(t.products).map(([slug, { pages }]) => [slug, { ...pages, recipes: t.sidebar.recipes }])),
    // the home page lists the products with their taglines in the language
    taglines: Object.fromEntries(products.map((product) => [product.slug, t.products[product.slug]?.tagline ?? product.tagline])),
    outline: { label: t.labels.outline },
    docFooter: { prev: t.labels.previous, next: t.labels.next },
    lastUpdated: { text: t.labels.lastUpdated },
    returnToTopLabel: t.labels.returnToTop,
    sidebarMenuLabel: t.labels.sidebarMenu,
    darkModeSwitchLabel: t.labels.darkMode,
    langMenuLabel: t.labels.languages,
  }
}

// the words of the search box in a language
function search(t: Words) {
  return {
    button: { buttonText: t.labels.search, buttonAriaLabel: t.labels.search },
    modal: {
      displayDetails: t.labels.search,
      resetButtonTitle: t.labels.reset,
      backButtonTitle: t.labels.close,
      noResultsText: t.labels.noResults,
      footer: { selectText: '↵', navigateText: '↑↓', closeText: 'Esc' },
    },
  }
}

const locales: Record<string, LocaleSpecificConfig<DefaultTheme.Config> & { label: string; lang: string; link?: string }> = {
  root: { label: 'English', lang: 'en', themeConfig: theme(words('en'), '') },
}

for (const language of languages) {
  const t = words(language)
  const name = new Intl.DisplayNames([language], { type: 'language' }).of(language) ?? language

  locales[language] = {
    label: name.charAt(0).toUpperCase() + name.slice(1),
    lang: language,
    link: `/${language}/`,
    description: t.description,
    themeConfig: theme(t, `/${language}`),
  }
}

// the PHP versions of @php-wasm/web the site does not load: without them in the build it ships PHP 8.3 alone
const stub = fileURLToPath(new URL('./live/stub.ts', import.meta.url))
const otherPhp = ['5-2', '7-4', '8-0', '8-1', '8-2', '8-4', '8-5'].map((version) => ({ find: `@php-wasm/web-${version}`, replacement: stub }))
// one language menu, for the translations of the site and any other language, in place of the theme's own
const menus = [
  { find: /^.*\/VPNavBarTranslations\.vue$/, replacement: fileURLToPath(new URL('./theme/LanguageMenu.vue', import.meta.url)) },
  { find: /^.*\/VPNavScreenTranslations\.vue$/, replacement: fileURLToPath(new URL('./theme/LanguageScreen.vue', import.meta.url)) },
]

export default defineConfig({
  title: 'EugeneErg docs',
  description: words('en').description,
  base: '/docs/',
  // the English pages copied for the browser to translate are files, not pages
  srcExclude: ['public/**'],
  cleanUrls: true,
  lastUpdated: true,
  vite: {
    resolve: { alias: [...otherPhp, ...menus] },
    // the runtime, its intl extension and ICU data are files the browser fetches when a page is translated
    assetsInclude: ['**/*.wasm', '**/*.so', '**/*.dat'],
    optimizeDeps: { exclude: ['@php-wasm/web', '@php-wasm/universal', '@php-wasm/web-8-3'] },
  },
  locales,
  themeConfig: {
    search: {
      provider: 'local',
      options: { locales: Object.fromEntries(languages.map((language) => [language, { translations: search(words(language)) }])) },
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/EugeneErg' }],
  },
})
