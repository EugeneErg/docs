<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { foundation } from '../../../scripts/products.mjs'
import PackageLinks from './PackageLinks.vue'
import { label, packages, short, useRelations } from './relations'

// One part of the map of the packages (docs/map.md): the libraries, the packages that join several of them, the
// packages of each framework, or the list of all.
const props = defineProps<{ part: 'libraries' | 'together' | 'frameworks' | 'all' }>()
const { theme } = useData()
const { words, summary, href } = useRelations()
const names = Object.keys(packages)
const cores = names.filter((name) => packages[name].core !== null)
const byName = (a: string, b: string) => label(a).localeCompare(label(b))

// a package joins libraries when it is built directly on two or more of them
const together = names
  .filter((name) => packages[name].core === null)
  .map((name) => ({ name, libraries: packages[name].requires.filter((other) => cores.includes(other)) }))
  .filter(({ libraries }) => libraries.length > 1)

const frameworks = [...new Set(names.map((name) => packages[name].framework).filter((name) => name !== null))]
  .map((framework) => ({ framework, names: names.filter((name) => packages[name].framework === framework).sort(byName) }))
  .sort((a, b) => b.names.length - a.names.length)

const about = (name: string): string => {
  const slug = packages[name].core

  return slug ? (theme.value.taglines as Record<string, string>)[slug] : summary(name)
}
const extensions = (name: string): string[] => packages[name].usedBy.filter((other) => packages[other].core === null)

const query = ref('')
const found = computed(() => {
  const parts = query.value.toLowerCase().split(/\s+/).filter(Boolean)

  return names
    .filter((name) => parts.every((part) => `${name} ${label(name)} ${summary(name)} ${packages[name].framework ?? ''}`.toLowerCase().includes(part)))
    .sort((a, b) => short(a).localeCompare(short(b)))
})
</script>

<template>
  <div v-if="props.part === 'libraries'" class="map-libraries">
    <article v-for="name in cores" :key="name">
      <h3><a :href="href(name)">{{ label(name) }}</a> <small v-if="packages[name].core === ''">{{ words.noSection }}<template v-if="packages[name].early">, {{ words.early }}</template></small></h3>
      <p>{{ about(name) }}</p>
      <dl>
        <dt>{{ words.requires }}</dt>
        <dd><PackageLinks v-if="packages[name].requires.length" :names="packages[name].requires" /><template v-else>{{ words.nothing }}</template></dd>
        <template v-if="extensions(name).length">
          <dt>{{ words.extensions }}</dt>
          <dd>
            <PackageLinks v-if="extensions(name).length <= 8" :names="extensions(name)" />
            <details v-else><summary>{{ words.packages }}: {{ extensions(name).length }}</summary><PackageLinks :names="extensions(name)" /></details>
          </dd>
        </template>
      </dl>
    </article>
    <article class="foundation">
      <h3><a :href="href(foundation)">{{ label(foundation) }}</a> <small>{{ words.foundation }}</small></h3>
      <p>{{ summary(foundation) }}</p>
      <dl><dt>{{ words.usedBy }}</dt><dd><PackageLinks :names="packages[foundation].usedBy" /></dd></dl>
    </article>
  </div>

  <ul v-else-if="props.part === 'together'" class="map-rows">
    <li v-for="row in together" :key="row.name">
      <div class="sum"><template v-for="(library, i) in row.libraries" :key="library"><b v-if="i">+</b><a class="core" :href="href(library)">{{ label(library) }}</a></template></div>
      <div><a :href="href(row.name)">{{ short(row.name) }}</a> <small v-if="packages[row.name].early">{{ words.early }}</small><p>{{ summary(row.name) }}</p></div>
    </li>
  </ul>

  <div v-else-if="props.part === 'frameworks'" class="map-rows">
    <section v-for="row in frameworks" :key="row.framework">
      <h3>{{ row.framework }}</h3>
      <ul><li v-for="name in row.names" :key="name"><a :href="href(name)">{{ short(name) }}</a><p>{{ summary(name) }}</p></li></ul>
    </section>
  </div>

  <div v-else class="map-all">
    <input id="map-filter" v-model="query" type="search" :placeholder="words.filter" :aria-label="words.filter">
    <p v-if="!found.length">{{ words.noMatch }}</p>
    <ul class="map-rows">
      <li v-for="name in found" :key="name">
        <div><a :href="href(name)">{{ short(name) }}</a> <small v-if="packages[name].early">{{ words.early }}</small><p>{{ summary(name) }}</p></div>
        <div v-if="packages[name].requires.length"><small>{{ words.requires }}</small> <PackageLinks :names="packages[name].requires" /></div>
      </li>
    </ul>
  </div>
</template>
