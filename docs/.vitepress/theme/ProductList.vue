<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { products } from '../../../scripts/products.mjs'

// The products of the home page, in the language of the page: the taglines are words of the theme, and a link
// leads to the product's pages in the language.
const { theme, localeIndex } = useData()
const prefix = computed(() => (localeIndex.value === 'root' ? '' : `/${localeIndex.value}`))
const tagline = (slug: string, english: string): string => (theme.value.taglines as Record<string, string> | undefined)?.[slug] ?? english
</script>

<template>
  <div class="products">
    <a v-for="product in products" :key="product.slug" :href="withBase(`${prefix}/${product.slug}/`)">
      <strong>{{ product.name }}</strong>
      <span>{{ tagline(product.slug, product.tagline) }}</span>
    </a>
  </div>
</template>
