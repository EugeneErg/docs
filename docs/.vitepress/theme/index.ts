import DefaultTheme from 'vitepress/theme'
import { defineClientComponent } from 'vitepress'
import type { Theme } from 'vitepress'
import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    // the regex playground: PHP runs in the browser only, so the page is built without it
    app.component('Playground', defineClientComponent(() => import('./Playground.vue')))
  },
} satisfies Theme
