import { withBase } from 'vitepress'

// The translator of the site, in PHP compiled to WebAssembly: the same packages bin/translate.php uses at build
// (core, Markdown formatter, free Google endpoint), packed with wasm/translate.php into translator.phar. The
// browser lends it the network — fetch() — and keeps its memory of translations (SQLite) between visits.

export type Progress = (step: 'runtime' | 'translating') => void

export interface Engine {
  translate(markdown: string, locale: string, name: string): Promise<string>
}

// the message of a PHP error, without the trace and the markup around it
function short(text: string): string {
  const message = text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

  return message.replace(/^.*?Uncaught (\w+\\)*\w+: /, '').replace(/ in phar:.*$/, '').slice(0, 300)
}

let engine: Promise<Engine> | null = null

const store = 'eugeneerg-docs'

// the files of the translator — the SQLite memory of translations and its cache — kept in IndexedDB
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(store, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('files')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function keep(name: string, bytes: Uint8Array | null = null): Promise<Uint8Array | null> {
  try {
    const db = await database()

    return await new Promise((resolve, reject) => {
      const files = db.transaction('files', bytes === null ? 'readonly' : 'readwrite').objectStore('files')
      const request = bytes === null ? files.get(name) : files.put(bytes, name)
      request.onsuccess = () => resolve(bytes ?? (request.result instanceof Uint8Array ? request.result : null))
      request.onerror = () => reject(request.error)
    })
  } catch {
    return null
  }
}

export function load(progress: Progress): Promise<Engine> {
  engine ??= (async () => {
    progress('runtime')
    const [{ loadWebRuntime }, { PHP }] = await Promise.all([import('@php-wasm/web'), import('@php-wasm/universal')])
    const [runtime, phar, memory, cache] = await Promise.all([
      loadWebRuntime('8.3', { extensions: ['intl'] }),
      fetch(withBase('/wasm/translator.phar')).then((response) => response.arrayBuffer()),
      keep('memory.sqlite'),
      keep('cache.ser'),
    ])
    const php = new PHP(runtime)
    php.writeFile('/translator.phar', new Uint8Array(phar))

    if (memory !== null) {
      php.writeFile('/memory.sqlite', memory)
    }

    if (cache !== null) {
      php.writeFile('/cache.ser', cache)
    }

    // an HTTP request of PHP, made by the browser: with the headers a page may send to another site without
    // asking it first (CORS), and a failure given back as the status 0
    php.onMessage(async (data: string) => {
      const request = JSON.parse(data) as { method: string, url: string, headers: Record<string, string>, body: string }
      const headers = Object.fromEntries(Object.entries(request.headers).filter(([name]) => ['accept', 'accept-language', 'content-type'].includes(name.toLowerCase())))

      // a refused request (Google's "too many requests" carries no CORS header, so the browser sees only a failure),
      // a 429 and a 5xx pass with time: they are tried again after a pause, the last answer is PHP's
      for (const pause of [1000, 3000, 0]) {
        try {
          const response = await fetch(request.url, {
            method: request.method,
            headers,
            body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
          })

          if (pause === 0 || (response.status !== 429 && response.status < 500)) {
            return JSON.stringify({ status: response.status, body: await response.text() })
          }
        } catch (error) {
          if (pause === 0) {
            return JSON.stringify({ status: 0, body: error instanceof Error ? error.message : String(error) })
          }
        }

        await new Promise((resolve) => setTimeout(resolve, pause))
      }

      return JSON.stringify({ status: 0, body: 'unreachable' })
    })

    let queue: Promise<unknown> = Promise.resolve()

    return {
      translate(markdown: string, locale: string, name: string): Promise<string> {
        const run = queue.then(async () => {
          // PHP's fatal error: php.run() rejects with it, older runtimes give it back as the result
          const result = await php.run({
            code: "<?php require 'phar:///translator.phar/translate.php';",
            env: { ICU_PAGE: markdown, ICU_LOCALE: locale, ICU_MEMORY: '/memory.sqlite', ICU_CACHE: '/cache.ser', ICU_NAME: name },
          }).catch((error: unknown) => {
            throw new Error(short(error instanceof Error ? error.message : String(error)))
          })

          if (result.errors !== '' || result.exitCode !== 0) {
            throw new Error(short(result.errors || result.text))
          }

          await keep('memory.sqlite', php.readFileAsBuffer('/memory.sqlite'))

          if (php.fileExists('/cache.ser')) {
            await keep('cache.ser', php.readFileAsBuffer('/cache.ser'))
          }

          return result.text
        })
        queue = run.catch(() => undefined)

        return run
      },
    }
  })()
  engine.catch(() => {
    engine = null
  })

  return engine
}
