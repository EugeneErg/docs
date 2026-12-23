import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import data from '../relations.json'

export interface Package {
  repo: string
  title: string | null
  // the slug of the product it is the core of; '' for a library without a section; null for any other package
  core: string | null
  // no release yet
  early?: boolean
  pages: Record<string, string>
  // the guide page of each product that tells what the package is for
  guides: Record<string, string>
  php: string | null
  requires: string[]
  suggests: string[]
  usedBy: string[]
  framework: string | null
}

// the packages and their relations, made by scripts/fetch-relations.mjs
export const packages = data as unknown as Record<string, Package>
export const short = (name: string): string => name.replace(/^[^/]+\//, '')
export const label = (name: string): string => packages[name].title ?? short(name)

// everything Composer installs of ours with a package, itself left out
export function installs(name: string, seen = new Set<string>()): string[] {
  for (const other of packages[name].requires) {
    if (!seen.has(other)) {
      seen.add(other)
      installs(other, seen)
    }
  }

  return [...seen].sort()
}

export function useRelations() {
  const { theme, localeIndex } = useData()
  const prefix = computed(() => (localeIndex.value === 'root' ? '' : `/${localeIndex.value}`))
  const words = computed(() => theme.value.relations as Record<string, string>)
  const summary = (name: string): string => (theme.value.summaries as Record<string, string>)[name] ?? ''

  // the page of a package: in the product the reader is in when it has one there
  function href(name: string, product?: string): string {
    const pkg = packages[name]

    if (pkg.core) {
      return withBase(`${prefix.value}/${pkg.core}/`)
    }

    const slug = product !== undefined && pkg.pages[product] ? product : Object.keys(pkg.pages)[0]

    return slug === undefined ? `https://github.com/EugeneErg/${pkg.repo}` : withBase(`${prefix.value}/${slug}/packages/${pkg.pages[slug]}`)
  }

  return { prefix, words, summary, href }
}
