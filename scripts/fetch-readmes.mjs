// Writes docs/<product>/packages/<slug>.md from the readme of every package, so a package is documented in one
// place: its repository. The pages of docs/ a package names in `reference` are written beside it, as
// <slug>-<page>.md. READMES_FROM=<dir> takes the readmes from local clones (<dir>/<repo>) instead.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { patiently } from './fetch.mjs';
import { owner, packagesOf, products, referenceOf } from './products.mjs';

const local = process.env.READMES_FROM;
const cache = new Map();

async function readme(repo, branch) {
  const key = `${repo}@${branch}`;

  if (!cache.has(key)) {
    cache.set(key, load(repo, branch));
  }

  return cache.get(key);
}

async function load(repo, branch) {
  return first(repo, branch, ['README.md', 'README.MD', 'readme.md']);
}

// the first of the files the repository has
async function first(repo, branch, files) {
  for (const file of files) {
    if (local) {
      try {
        return { text: await readFile(join(local, repo, file), 'utf8'), file };
      } catch {
        continue;
      }
    }

    const response = await patiently(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${file}`);

    if (response.ok) {
      return { text: await response.text(), file };
    }
  }

  throw new Error(`${repo} has no ${files.join(' or ')} on ${branch}`);
}

// relative links and images point into the repository (images as raw files), but those to a file the site has a page
// of: `pages` is its path in the repository => the page. `file` is where the text is, which its links start from
function absolute(markdown, repo, branch, file, pages) {
  return markdown.replace(/\]\(([^)\s]+)\)/g, (match, url) => {
    if (/^([a-z]+:|#|\/)/i.test(url)) {
      return match;
    }

    const [, path, anchor] = /^([^#]*)(.*)$/.exec(url);
    const target = posix.join(posix.dirname(file), path);

    if (pages.has(target)) {
      return `](./${pages.get(target)}${anchor})`;
    }

    const kind = /\.(png|jpe?g|gif|svg|webp)$/i.test(url) ? 'raw' : 'blob';

    return `](https://github.com/${owner}/${repo}/${kind}/${branch}/${target}${anchor})`;
  });
}

let count = 0;

for (const product of products) {
  const target = new URL(`../docs/${product.slug}/packages/`, import.meta.url);
  await mkdir(target, { recursive: true });

  for (const pkg of packagesOf(product)) {
    const branch = pkg.branch ?? 'main';
    const reference = referenceOf(pkg);
    const documents = [{ ...(await readme(pkg.repo, branch)), slug: pkg.slug, title: pkg.name }];

    for (const { page, slug, text: title } of reference) {
      documents.push({ ...(await first(pkg.repo, branch, [`docs/${page}.md`])), slug, title: `${title} · ${pkg.name}` });
    }

    const pages = new Map(documents.map(({ file, slug }) => [file, slug]));
    const source = `https://github.com/${owner}/${pkg.repo}`;

    for (const { text, file, slug, title } of documents) {
      const page = [
        '---',
        `title: ${JSON.stringify(title)}`,
        'editLink: false',
        '---',
        '',
        // readmes are not Vue templates: "{{ }}" and the like are text
        '<div v-pre>',
        '',
        absolute(text, pkg.repo, branch, file, pages).trim(),
        '',
        '</div>',
        '',
        '---',
        '',
        `<small>From the [${file}](${source}/blob/${branch}/${file}) of [${owner}/${pkg.repo}](${source}) · \`composer require ${pkg.name}\`</small>`,
        '',
      ].join('\n');

      await writeFile(new URL(`${slug}.md`, target), page);
      count++;
    }
  }

  const index = [
    '# Packages',
    '',
    `Every package of ${product.name} has its own repository and release; its page here is its readme.`,
    '',
  ];

  for (const group of product.packages) {
    index.push(`## ${group.title}`, '', '| Package | |', '|---|---|');

    for (const pkg of group.packages) {
      index.push(`| [\`${pkg.name}\`](./${pkg.slug}) | ${pkg.summary} |`);
    }

    index.push('');
  }

  await writeFile(new URL('index.md', target), index.join('\n'));
}

console.log(`${count} package pages written.`);
