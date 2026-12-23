<script setup lang="ts">
import { label, packages, useRelations } from './relations'

// links to packages; the core of a product stands out, as the library a reader knows by name
defineProps<{ names: string[], product?: string }>()
const { href } = useRelations()
</script>

<template>
  <span class="package-links">
    <a v-for="name in names" :key="name" :href="href(name, product)" :class="{ core: packages[name].core !== null }">{{ label(name) }}</a>
  </span>
</template>
