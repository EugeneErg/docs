---
layout: home

hero:
  name: EugeneErg docs
  text: PHP libraries, documented the same way
  tagline: Every product here has the same sections in the same order — why it exists and when not to use it, how it compares, how to start, the guide, recipes and its packages.
---

<script setup>
import { withBase } from 'vitepress'
import { products } from '../scripts/products.mjs'
</script>

<div class="products">
  <a v-for="product in products" :key="product.slug" :href="withBase(`/${product.slug}/`)">
    <strong>{{ product.name }}</strong>
    <span>{{ product.tagline }}</span>
  </a>
</div>
