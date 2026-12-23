<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { products } from '../../../scripts/products.mjs'
import PackageLinks from './PackageLinks.vue'
import { installs, packages, useRelations } from './relations'

// What a package is built on and what uses it: above its readme, and under the features of a product's home page
// for the core of the product.
const { page, theme } = useData()
const { prefix, words } = useRelations()

const place = computed(() => {
  const path = page.value.relativePath.slice(prefix.value.length)
  const [, product, slug] = /^([^/]+)\/(?:packages\/([^/]+)|index)\.md$/.exec(path) ?? []

  return slug === 'index' ? undefined : { product, slug }
})
const name = computed(() => {
  const { product, slug } = place.value ?? {}

  return product === undefined
    ? undefined
    : Object.keys(packages).find((key) => (slug === undefined ? packages[key].core === product : packages[key].pages[product] === slug))
})
const pkg = computed(() => (name.value === undefined ? undefined : packages[name.value]))
// the page of the guide that tells what the package is for: the readme below it is the reference
const guide = computed(() => {
  const product = place.value?.product
  const link = product === undefined || place.value?.slug === undefined ? undefined : pkg.value?.guides[product]
  const english = products.find(({ slug }) => slug === product)?.guide.flatMap((group) => group.items).find((item) => item.link === link)?.text
  const titles = theme.value.guides as Record<string, Record<string, string>>

  return link === undefined || product === undefined ? undefined : { link, text: titles[product]?.[link] ?? english ?? link }
})
// what comes along beyond the packages named above it
const indirect = computed(() => (name.value === undefined ? [] : installs(name.value).filter((other) => !packages[name.value!].requires.includes(other))))
</script>

<template>
  <section v-if="name && pkg" class="package-relations" :class="{ home: place?.slug === undefined }">
    <!-- a readme says it itself -->
    <code v-if="place?.slug === undefined">composer require {{ name }}</code>
    <a v-if="guide" class="guide-link" :href="withBase(`${prefix}/${place?.product}/${guide.link}`)">{{ words.guide }}: {{ guide.text }}</a>
    <dl>
      <div>
        <dt>{{ words.requires }}</dt>
        <dd><PackageLinks v-if="pkg.requires.length" :names="pkg.requires" :product="place?.product" /><template v-else>{{ words.nothing }}</template></dd>
      </div>
      <div v-if="indirect.length">
        <dt>{{ words.installs }}</dt>
        <dd><PackageLinks :names="indirect" :product="place?.product" /></dd>
      </div>
      <div v-if="pkg.suggests.length">
        <dt>{{ words.worksWith }}</dt>
        <dd><PackageLinks :names="pkg.suggests" :product="place?.product" /></dd>
      </div>
      <div v-if="pkg.usedBy.length">
        <dt>{{ words.usedBy }}</dt>
        <dd>
          <PackageLinks v-if="pkg.usedBy.length <= 8" :names="pkg.usedBy" :product="place?.product" />
          <details v-else><summary>{{ words.packages }}: {{ pkg.usedBy.length }}</summary><PackageLinks :names="pkg.usedBy" :product="place?.product" /></details>
        </dd>
      </div>
      <div v-if="pkg.php">
        <dt>{{ words.php }}</dt>
        <dd>{{ pkg.php }}</dd>
      </div>
    </dl>
    <a class="map-link" :href="withBase(`${prefix}/map`)">{{ words.openMap }}</a>
  </section>
</template>
