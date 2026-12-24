// Writes docs/<product>/packages/<slug>.md from the readme of every package, so a package is documented in one
// place: its repository. READMES_FROM=<dir> takes the readmes from local clones (<dir>/<repo>) instead.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { patiently } from './fetch.mjs';
import { owner, packagesOf, products } from './products.mjs';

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
  for (const file of ['README.md', 'README.MD', 'readme.md']) {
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

  throw new Error(`${repo} has no README.md, README.MD or readme.md on ${branch}`);
}

// relative links and images point into the repository (images as raw files)
function absolute(markdown, repo, branch) {
  return markdown.replace(/\]\(([^)\s]+)\)/g, (match, url) => {
    if (/^([a-z]+:|#|\/)/i.test(url)) {
      return match;
    }

    const kind = /\.(png|jpe?g|gif|svg|webp)$/i.test(url) ? 'raw' : 'blob';

    return `](https://github.com/${owner}/${repo}/${kind}/${branch}/${url.replace(/^\.\//, '')})`;
  });
}

let count = 0;

for (const product of products) {
  const target = new URL(`../docs/${product.slug}/packages/`, import.meta.url);
  await mkdir(target, { recursive: true });

  for (const pkg of packagesOf(product)) {
    const branch = pkg.branch ?? 'main';
    const { text, file } = await readme(pkg.repo, branch);
    const source = `https://github.com/${owner}/${pkg.repo}`;
    const page = [
      '---',
      `title: ${JSON.stringify(pkg.name)}`,
      'editLink: false',
      '---',
      '',
      // readmes are not Vue templates: "{{ }}" and the like are text
      '<div v-pre>',
      '',
      absolute(text, pkg.repo, branch).trim(),
      '',
      '</div>',
      '',
      '---',
      '',
      `<small>From the [${file}](${source}/blob/${branch}/${file}) of [${owner}/${pkg.repo}](${source}) · \`composer require ${pkg.name}\`</small>`,
      '',
    ].join('\n');

    await writeFile(new URL(`${pkg.slug}.md`, target), page);
    count++;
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
