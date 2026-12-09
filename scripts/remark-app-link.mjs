/**
 * `[text](app:/path)` → `{origin}path`.
 * Origin is `https://www.vocalace.com/` or `https://www.vocalace.com.cn/` per build.
 * Astro 7 uses Sätteri, so the rewrite runs as a hast plugin, not remark.
 * @param {string} origin
 * @param {string} url
 */
export function rewriteAppUrl(origin, url) {
  if (!url.startsWith('app:')) {
    return url
  }
  const path = url.slice('app:'.length)
  if (!path.startsWith('/')) {
    throw new Error(`app: link must start with /: ${url}`)
  }
  return `${origin.replace(/\/$/, '')}${path}`
}

/** @param {string} origin */
export function satteriAppLink(origin) {
  if (!origin) {
    throw new Error('app-link: origin is required')
  }
  return {
    name: 'app-link',
    element: {
      filter: ['a'],
      visit(node, ctx) {
        const href = node.properties?.href
        if (typeof href !== 'string' || !href.startsWith('app:')) {
          return
        }
        ctx.setProperty(node, 'href', rewriteAppUrl(origin, href))
      },
    },
  }
}

/** @param {string} origin */
export function appLinkIntegration(origin) {
  const plugin = satteriAppLink(origin)
  return {
    name: 'app-link',
    hooks: {
      'astro:config:setup': ({ config }) => {
        const processor = config.markdown?.processor
        if (!processor || processor.name !== 'satteri') {
          throw new Error('app-link: markdown processor is not satteri')
        }
        processor.options.hastPlugins.push(() => plugin)
      },
    },
  }
}

/**
 * Unified remark plugin (tests / if the processor is switched back).
 * @param {{ origin: string }} options
 */
export default function remarkAppLink({ origin }) {
  if (!origin) {
    throw new Error('remark-app-link: origin is required')
  }
  return (tree) => walk(tree, (node) => {
    if ((node.type !== 'link' && node.type !== 'definition') || typeof node.url !== 'string') {
      return
    }
    node.url = rewriteAppUrl(origin, node.url)
  })
}

/** @param {unknown} node @param {(n: Record<string, unknown>) => void} fn */
function walk(node, fn) {
  if (!node || typeof node !== 'object') {
    return
  }
  const rec = /** @type {Record<string, unknown>} */ (node)
  fn(rec)
  if (Array.isArray(rec.children)) {
    for (const child of rec.children) {
      walk(child, fn)
    }
  }
}
