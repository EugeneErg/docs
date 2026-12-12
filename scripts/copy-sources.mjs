// Copies the English pages (docs/**/*.md, the package pages made by `npm run readmes` included) to
// docs/public/sources/, where the browser reads a page to translate it into a language the site has no
// translation for (docs/.vitepress/theme/LiveTranslation.vue).
import { cp, readdir, rm } from 'node:fs/promises'
import { readFileSync } from 'node:fs'

const docs = new URL('../docs/', import.meta.url)
const target = new URL('./public/sources/', docs)
const languages = JSON.parse(readFileSync(new URL('../i18n/languages.json', import.meta.url), 'utf8'))
const skip = new Set(['.vitepress', 'public', ...languages])

await rm(target, { recursive: true, force: true })

for (const entry of await readdir(docs, { withFileTypes: true })) {
  if (!skip.has(entry.name)) {
    await cp(new URL(entry.name + (entry.isDirectory() ? '/' : ''), docs), new URL(entry.name + (entry.isDirectory() ? '/' : ''), target), {
      recursive: true,
      filter: (source) => !source.includes('/.') && (source.endsWith('.md') || !source.split('/').pop().includes('.')),
    })
  }
}

console.log('English pages copied to docs/public/sources/.')
