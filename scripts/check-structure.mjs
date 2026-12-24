// Checks that every product follows STRUCTURE.md: the fixed pages exist and carry their fixed headings, every page
// is in the sidebar and every sidebar entry has a page. Runs before every build; a product that drifts fails it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { packagesOf, products, standards } from './products.mjs';

const root = new URL('../docs/', import.meta.url);
const errors = [];

const headings = (text, level) =>
  text
    .replace(/```[\s\S]*?```/g, '')
    .split('\n')
    .filter((line) => line.startsWith('#'.repeat(level) + ' '))
    .map((line) => line.slice(level + 1).trim());

// page → [h1 (a pattern or exact), required h2s, the h2 that must come last (or null)]
const fixed = (product) => ({
  why: [/^Why /, ['When not to use it'], null],
  comparison: ['Comparison', ['When to pick something else'], 'When to pick something else'],
  'getting-started': ['Getting started', ['Install', 'Next'], 'Next'],
  recipes: ['Recipes', [], null],
});

for (const product of products) {
  const dir = new URL(`${product.slug}/`, root);
  const read = (page) => readFileSync(new URL(`${page}.md`, dir), 'utf8');
  const pages = new Set(['index']);

  for (const [page, [h1, h2s, last]] of Object.entries(fixed(product))) {
    pages.add(page);

    if (!existsSync(new URL(`${page}.md`, dir))) {
      errors.push(`${product.slug}: ${page}.md is missing`);
      continue;
    }

    const text = read(page);
    const [title] = headings(text, 1);
    const sections = headings(text, 2);

    if (h1 instanceof RegExp ? !h1.test(title ?? '') : title !== h1) {
      errors.push(`${product.slug}/${page}: the title must be ${h1 instanceof RegExp ? `like ${h1}` : `"${h1}"`}, not "${title}"`);
    }

    for (const h2 of h2s) {
      if (!sections.includes(h2)) {
        errors.push(`${product.slug}/${page}: no "## ${h2}" section`);
      }
    }

    if (last && sections.at(-1) !== last) {
      errors.push(`${product.slug}/${page}: "## ${last}" must be the last section`);
    }
  }

  for (const group of product.guide) {
    for (const item of group.items) {
      pages.add(item.link);

      if (!existsSync(new URL(`${item.link}.md`, dir))) {
        errors.push(`${product.slug}: the sidebar lists ${item.link}, but ${item.link}.md is missing`);
      } else if (headings(read(item.link), 1).length !== 1) {
        errors.push(`${product.slug}/${item.link}: a guide page has exactly one "# " title`);
      }
    }
  }

  for (const extra of product.extras) {
    if (!/^https?:/.test(extra.link)) {
      pages.add(extra.link);
    }
  }

  for (const file of readdirSync(dir)) {
    if (file.endsWith('.md') && !pages.has(file.slice(0, -3))) {
      errors.push(`${product.slug}: ${file} is in no sidebar group of scripts/products.mjs`);
    }
  }

  // a package around the core is told of in the guide, not only in its readme
  const guide = [...pages].filter((page) => existsSync(new URL(`${page}.md`, dir))).map(read).join('\n');

  for (const pkg of packagesOf(product)) {
    if (pkg.repo !== product.repo && !guide.includes(pkg.name) && !new RegExp(`packages/${pkg.slug}(?![\\w-])`).test(guide)) {
      errors.push(`${product.slug}: no page of the guide tells of ${pkg.name}`);
    }

    if (pkg.guide && !pages.has(pkg.guide)) {
      errors.push(`${product.slug}: the guide page "${pkg.guide}" of ${pkg.name} does not exist`);
    }
  }

  const home = read('index');
  const actions = [...home.matchAll(/^\s+link: (\S+)$/gm)].map((match) => match[1]);
  const expected = [`/${product.slug}/getting-started`, `/${product.slug}/why`, `/${product.slug}/comparison`];

  if (!/^layout: home$/m.test(home) || actions.slice(0, 3).join() !== expected.join()) {
    errors.push(`${product.slug}/index: the hero actions must be ${expected.join(', ')}`);
  }

  if ((home.match(/^  - title: /gm) ?? []).length !== 6) {
    errors.push(`${product.slug}/index: the home page has exactly 6 features`);
  }
}

for (const standard of standards) {
  const dir = new URL(`standards/${standard.slug}/`, root);
  const listed = new Set(standard.pages.map((page) => `${page.link || 'index'}.md`));
  const there = existsSync(dir) ? readdirSync(dir).filter((file) => file.endsWith('.md')) : [];

  for (const file of listed) {
    if (!there.includes(file)) {
      errors.push(`standards/${standard.slug}: the sidebar lists ${file}, but it is missing`);
    } else if (headings(readFileSync(new URL(file, dir), 'utf8'), 1).length !== 1) {
      errors.push(`standards/${standard.slug}/${file}: a page has exactly one "# " title`);
    }
  }

  for (const file of there) {
    if (!listed.has(file)) {
      errors.push(`standards/${standard.slug}: ${file} is in no sidebar of scripts/products.mjs`);
    }
  }
}

if (errors.length > 0) {
  console.error(errors.map((error) => `✗ ${error}`).join('\n'));
  process.exit(1);
}

console.log(`${products.length} products follow STRUCTURE.md.`);
