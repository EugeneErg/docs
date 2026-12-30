# The structure of every product

Every product of the site has the same sections in the same order, so a reader who knows one knows where to look in
all of them. `npm run structure` (part of every build) checks the rules marked **checked**; the build fails when a
product breaks one.

```
docs/<product>/
  index.md             the product's home page
  why.md               Introduction → Why this library
  comparison.md        Introduction → Comparison
  getting-started.md   Introduction → Getting started
  <topic>.md …         the guide: the product's own pages, in groups
  recipes.md           Practice → Recipes, then the product's extras (a playground, an example)
  packages/            Packages: one page per package, built from its readme — never edited here
```

The sidebar is the same for every product and is built from `scripts/products.mjs`; the only part a product chooses
is its guide groups and its extras. **Checked:** every page of a product is in its sidebar, and every sidebar
entry has a page.

## index.md — the home page

- `layout: home`, a hero with `name`, `text` (one line: what it is) and `tagline` (two sentences: what it gives).
- **Checked:** the hero actions are, in this order, *Get started* → `getting-started`, *Why this library?* →
  `why`, *Comparison* → `comparison`.
- **Checked:** exactly 6 features: a bold title and one or two sentences each.

## why.md — Why this library

1. **Checked:** a title that starts with *Why*.
2. The problem, in a paragraph or two: what the usual ways do and what they lose.
3. A short example of this library's way.
4. What you get: 4–6 bullets, each a **bold claim** and a sentence, linking to the guide page that explains it.
5. **Checked:** `## When not to use it` — honest cases, each with what to use instead.
6. A closing line that links to the comparison.

## comparison.md — Comparison

1. Front matter `aside: false` and `pageClass: comparison-page` (a full-width table).
2. **Checked:** the title *Comparison*.
3. A paragraph: which alternatives and why those, and **the date the facts were checked**.
4. `## Features` — a table, this library in the first column. Optional sections after it: `## Speed` with a
   benchmark, sections about particular areas.
5. **Checked:** `## When to pick something else` is the last section: when another tool is the better choice,
   each bullet naming it.

## getting-started.md — Getting started

1. **Checked:** the title *Getting started*, a section `## Install` with `composer require` and the
   requirements.
2. The shortest working example, then two or three steps that build on it.
3. **Checked:** `## Next` is the last section: 3–5 links into the guide, each with what it covers.

## Guide pages

One `# ` title per page (**checked**), `## ` sections for tasks. Code first, then what it does and what it refuses.
Links between pages of one product: relative (`./schemas`) or absolute (`/open-api/schemas`).

## Packages around the core

A readme is a reference: it says all a package can do. The guide says when to take it and shows the first use.

- **Checked:** every package but the core is named or linked on a page of the guide.
- A package that adds an ability of its own has a page: what it is for, the shortest use, what else it can do, and
  when it is not needed. Packages of one kind (formats, providers) share a page with a table to choose by.
- `guide` of the package in `scripts/products.mjs` is that page; the page of the package links to it.
- A readme too long to read keeps its reference in `docs/` of its repository; `reference` of the package names those
  pages, and the site has each beside the readme.

## recipes.md — Recipes

**Checked:** the title *Recipes*. Every recipe is a `## ` section named after the task (*A webhook in plain PHP*,
not *Webhooks*), with complete code and a link to the guide page behind it.

## Standards

A standard says what goes between programs, whoever writes them, so it has none of the pages above. It lives in
`docs/standards/<slug>/` and is listed in `standards` of `scripts/products.mjs`. It begins with `index.md`: what it is,
its words, what is not decided. **Checked:** every page is in the sidebar, every sidebar entry has a page.

## A new product

1. Add it to `scripts/products.mjs`: slug, name, tagline, repository, guide groups, extras, packages.
2. Write `docs/<slug>/` from the sections above.
3. `npm run structure`, then `npm run dev`.
