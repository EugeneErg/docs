<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { packagesOf, products, unlisted } from '../../../scripts/products.mjs'
import { packages, useRelations } from './relations'

// The products of the home page, in the language of the page: the taglines are words of the theme, and a link
// leads to the product's pages in the language. Libraries without a section yet follow, with a link to GitHub.
const { theme } = useData()
const { prefix, words, summary, href } = useRelations()
const tagline = (slug: string, english: string): string => (theme.value.taglines as Record<string, string> | undefined)?.[slug] ?? english

const cards = computed(() => [
  ...products.map((product) => {
    const names = packagesOf(product).map((pkg) => pkg.name)

    return {
      name: product.name,
      text: tagline(product.slug, product.tagline),
      link: withBase(`${prefix.value}/${product.slug}/`),
      packages: names.length,
      frameworks: [...new Set(names.map((name) => packages[name].framework).filter((name) => name !== null))].join(', '),
    }
  }),
  ...unlisted.filter((pkg) => pkg.core).map((pkg) => ({ name: pkg.title, text: summary(pkg.name), link: href(pkg.name), packages: 0, frameworks: '', early: pkg.early ?? false })),
])
</script>

<template>
  <div class="products">
    <a v-for="card in cards" :key="card.name" :href="card.link">
      <strong>{{ card.name }}</strong>
      <span>{{ card.text }}</span>
      <small v-if="card.packages">{{ words.packages }}: {{ card.packages }}<template v-if="card.frameworks"> · {{ card.frameworks }}</template></small>
      <small v-else>{{ words.noSection }}<template v-if="'early' in card && card.early">, {{ words.early }}</template></small>
    </a>
  </div>
</template>
