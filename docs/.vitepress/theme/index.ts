import DefaultTheme from 'vitepress/theme'
import { defineClientComponent } from 'vitepress'
import type { Theme } from 'vitepress'
import { h } from 'vue'
import LiveTranslation from './LiveTranslation.vue'
import MachineNotice from './MachineNotice.vue'
import ProductList from './ProductList.vue'
import './style.css'

// the default theme, with a notice on the pages a provider translated and no person checked yet, and any other
// language translated in the visitor's browser; the language menu is LanguageMenu (see the aliases in config.mts)
export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
    'doc-before': () => [h(MachineNotice), h(LiveTranslation)],
    'home-hero-before': () => [h(MachineNotice), h(LiveTranslation)],
  }),
  enhanceApp({ app }) {
    // the products of the home page, in the language of the page
    app.component('ProductList', ProductList)
    // the regex playground: PHP runs in the browser only, so the page is built without it
    app.component('Playground', defineClientComponent(() => import('./Playground.vue')))
  },
} satisfies Theme
