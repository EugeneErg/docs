import MarkdownIt from 'markdown-it'
import { withBase } from 'vitepress'

const markdown = new MarkdownIt({ html: true, linkify: false, typographer: false })

// the front matter of a page and the rest
export function split(page: string): { frontmatter: string, body: string } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(page)

  return match === null ? { frontmatter: '', body: page } : { frontmatter: match[1], body: page.slice(match[0].length) }
}

// a value of the front matter, as the translator writes it: plain or in double quotes
export function values(frontmatter: string, key: string): string[] {
  const found: string[] = []

  for (const line of frontmatter.split('\n')) {
    const match = new RegExp(`^\\s*(?:- )?${key}:\\s+(.*)$`).exec(line)

    if (match !== null) {
      found.push(match[1].startsWith('"') ? JSON.parse(match[1]) : match[1])
    }
  }

  return found
}

// the page as VitePress shows it: headings with their ids, links to the site under its base, and the code
// blocks VitePress highlighted, in their order (a translation keeps them as they are)
export function html(body: string, highlighted: string[]): string {
  let code = 0

  return markdown.render(body)
    .replace(/<h([1-6])>([\s\S]*?)\s*\{#([\w-]+)\}<\/h\1>/g, '<h$1 id="$3" tabindex="-1">$2 <a class="header-anchor" href="#$3" aria-label="Permalink">&#8203;</a></h$1>')
    .replace(/href="(\/(?!\/)[^"]*)"/g, (_, url: string) => `href="${withBase(url)}"`)
    .replace(/<pre><code[\s\S]*?<\/code><\/pre>/g, (block) => highlighted[code++] ?? block)
}
