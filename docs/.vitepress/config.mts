import { defineConfig, type DefaultTheme } from 'vitepress'
import { products } from '../../scripts/products.mjs'

type Product = (typeof products)[number]

const external = (link: string) => /^https?:/.test(link)
const page = (product: Product, link: string) => (external(link) ? link : `/${product.slug}/${link}`)

// The same skeleton for every product: see STRUCTURE.md
function sidebar(product: Product): DefaultTheme.SidebarItem[] {
  return [
    {
      text: 'Introduction',
      items: [
        { text: 'Why this library', link: page(product, 'why') },
        { text: 'Comparison', link: page(product, 'comparison') },
        { text: 'Getting started', link: page(product, 'getting-started') },
      ],
    },
    ...product.guide.map((group) => ({
      text: group.text,
      items: group.items.map((item) => ({ text: item.text, link: page(product, item.link) })),
    })),
    {
      text: 'Practice',
      items: [
        { text: 'Recipes', link: page(product, 'recipes') },
        ...product.extras.map((item) => ({ text: item.text, link: page(product, item.link) })),
      ],
    },
    {
      text: 'Packages',
      collapsed: product.packages.length > 3,
      items: [
        { text: 'All packages', link: page(product, 'packages/') },
        ...product.packages.flatMap((group) =>
          group.packages.map((pkg) => ({ text: pkg.name.replace(/^eugene-?erg\//, ''), link: page(product, `packages/${pkg.slug}`) })),
        ),
      ],
    },
  ]
}

export default defineConfig({
  title: 'EugeneErg docs',
  description: 'Documentation of the PHP libraries of Eugene Erg: validation, collections, i18n, OpenAPI, regular expressions, Telegram bots.',
  base: '/docs/',
  cleanUrls: true,
  lastUpdated: true,
  themeConfig: {
    nav: [
      {
        text: 'Products',
        items: products.map((product) => ({
          text: product.name,
          link: `/${product.slug}/`,
          activeMatch: `^/${product.slug}/`,
        })),
      },
    ],
    sidebar: Object.fromEntries(products.map((product) => [`/${product.slug}/`, sidebar(product)])),
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: 'https://github.com/EugeneErg' }],
    editLink: {
      pattern: 'https://github.com/EugeneErg/docs/edit/main/docs/:path',
    },
    footer: { message: 'MIT licensed' },
  },
})
