// Writes docs/.vitepress/relations.json: which of our packages each package requires, suggests and is used by, read
// from its composer.json, so the site never states a relation the packages do not have. READMES_FROM=<dir> takes
// the files from local clones (<dir>/<repo>) instead, as for the readmes.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { patiently } from './fetch.mjs';
import { owner, packagesOf, products, unlisted } from './products.mjs';

const local = process.env.READMES_FROM;
const ours = (name) => /^eugene-?erg\//.test(name);
const frameworks = { laravel: 'Laravel', symfony: 'Symfony', codeigniter: 'CodeIgniter', yii: 'Yii', wordpress: 'WordPress', phpunit: 'PHPUnit' };

async function composer(repo, branch = 'main') {
  if (local) {
    return JSON.parse(await readFile(join(local, repo, 'composer.json'), 'utf8'));
  }

  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/composer.json`;
  const response = await patiently(url);

  if (!response.ok) {
    throw new Error(`${url}: ${response.status}`);
  }

  return response.json();
}

// a package listed by several products has a page in each; the first is its own
const packages = {};

for (const product of products) {
  for (const pkg of packagesOf(product)) {
    const core = pkg.repo === product.repo;
    packages[pkg.name] ??= { repo: pkg.repo, branch: pkg.branch, title: core ? product.name : null, core: core ? product.slug : null, pages: {}, guides: {} };
    packages[pkg.name].pages[product.slug] = pkg.slug;

    if (pkg.guide) {
      packages[pkg.name].guides[product.slug] = pkg.guide;
    }
  }
}

for (const pkg of unlisted) {
  packages[pkg.name] = { repo: pkg.repo, branch: pkg.branch, title: pkg.title ?? null, core: pkg.core ? '' : null, early: pkg.early ?? false, pages: {}, guides: {} };
}

await Promise.all(Object.entries(packages).map(async ([name, pkg]) => {
  const { require = {}, suggest = {} } = await composer(pkg.repo, pkg.branch);
  pkg.php = require.php ?? null;
  pkg.requires = Object.keys(require).filter(ours).sort();
  pkg.suggests = Object.keys(suggest).filter(ours).sort();
  pkg.framework = Object.entries(frameworks).find(([key]) => name.split('/')[1].split('-').includes(key))?.[1] ?? null;
  delete pkg.branch;
}));

// A package may start to need a new one at any time, by a commit in its own repository. That must not stop a build of
// this site that has nothing to do with it: the relation is left out and told of, as an annotation of the run on GitHub.
const listed = (name) => (other) => {
  if (packages[other]) {
    return true;
  }

  console.warn(`${process.env.GITHUB_ACTIONS ? '::warning::' : '! '}${name} needs ${other}, which scripts/products.mjs does not list`);

  return false;
};

for (const [name, pkg] of Object.entries(packages)) {
  pkg.requires = pkg.requires.filter(listed(name));
  pkg.suggests = pkg.suggests.filter(listed(name));
}

for (const pkg of Object.values(packages)) {
  pkg.usedBy = [];
}

for (const name of Object.keys(packages).sort()) {
  packages[name].requires.forEach((other) => packages[other].usedBy.push(name));
}

await writeFile(new URL('../docs/.vitepress/relations.json', import.meta.url), JSON.stringify(packages, null, 1) + '\n');
console.log(`The relations of ${Object.keys(packages).length} packages written to docs/.vitepress/relations.json.`);
