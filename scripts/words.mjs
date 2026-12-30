// Writes docs/.vitepress/locales/en.json: every word of the theme — menus, sidebars, labels, the notices of a
// translation — in English, made from scripts/products.mjs so the registry stays the one place a title is written.
// It is the source of the catalog of the theme in every language (i18n/{language}/theme.xlf), from which
// bin/translate.php writes docs/.vitepress/locales/{language}.json; config.mts reads the file of each language.
import { mkdir, writeFile } from 'node:fs/promises';
import { packagesOf, products, referenceOf, standards, unlisted } from './products.mjs';

const words = {
  description: 'Documentation of the PHP libraries of Eugene Erg: validation, collections, i18n, OpenAPI, regular expressions, Telegram bots, sign-in, dialogs.',
  nav: { products: 'Products', standards: 'Standards', map: 'How they fit together' },
  sidebar: {
    introduction: 'Introduction',
    why: 'Why this library',
    comparison: 'Comparison',
    gettingStarted: 'Getting started',
    practice: 'Practice',
    recipes: 'Recipes',
    packages: 'Packages',
    allPackages: 'All packages',
  },
  products: Object.fromEntries(products.map((product) => [product.slug, {
    tagline: product.tagline,
    groups: Object.fromEntries(product.guide.map((group) => [group.text, group.text])),
    pages: Object.fromEntries([
      ...product.guide.flatMap((group) => group.items),
      ...product.extras,
      ...packagesOf(product).flatMap(referenceOf).map(({ slug, text }) => ({ link: `packages/${slug}`, text })),
    ].map((item) => [item.link, item.text])),
  }])),
  standards: Object.fromEntries(standards.map((standard) => [standard.slug, {
    pages: Object.fromEntries(standard.pages.map((page) => [page.link || 'index', page.text])),
  }])),
  // the relations of the packages: the map and the panel of a package (PackageMap.vue, PackageRelations.vue)
  relations: {
    requires: 'Built on',
    nothing: 'None of our packages',
    usedBy: 'Used by',
    worksWith: 'Works with, if installed',
    installs: 'Composer also installs',
    php: 'PHP',
    extensions: 'Packages that extend it',
    packages: 'Packages',
    frameworks: 'Frameworks',
    noSection: 'on GitHub',
    early: 'no release yet',
    filter: 'Filter by name or purpose',
    noMatch: 'No package matches.',
    foundation: 'The foundation',
    guide: 'What it is for',
    openMap: 'The whole map',
  },
  summaries: Object.fromEntries([...products.flatMap(packagesOf), ...unlisted].map((pkg) => [pkg.name, pkg.summary])),
  footer: { license: 'MIT licensed' },
  machine: {
    notice: 'This page was translated by machine and is not checked by a person yet.',
    original: 'Read it in English',
    correct: 'Correct the translation',
  },
  labels: {
    outline: 'On this page',
    editLink: 'Edit this page',
    lastUpdated: 'Last updated',
    previous: 'Previous page',
    next: 'Next page',
    returnToTop: 'Return to top',
    sidebarMenu: 'Menu',
    darkMode: 'Appearance',
    languages: 'Change language',
    search: 'Search',
    noResults: 'No results for',
    reset: 'Reset search',
    close: 'Close search',
  },
  language: {
    ready: 'Translated',
    browser: 'Translated in your browser',
    other: 'Another language',
    placeholder: 'Name or code of a language',
    translate: 'Translate',
  },
};

const target = new URL('../docs/.vitepress/locales/', import.meta.url);
await mkdir(target, { recursive: true });
await writeFile(new URL('en.json', target), JSON.stringify(words, null, 4) + '\n');

console.log('The words of the theme written to docs/.vitepress/locales/en.json.');
