import { readFile, writeFile } from 'node:fs/promises'
import { lessonMdPath, resolveSlugs } from './extract'

export interface InsertResult {
  changed: boolean
  reason: string
  md: string
}

export function insertIntoMarkdown(md: string): InsertResult {
  if (/\bdata-vt\s*=/.test(md)) {
    return { changed: false, reason: 'already', md }
  }
  const start = md.search(/^## 口型\s*$/m)
  if (start < 0) {
    throw new Error('没有「## 口型」')
  }
  const headEnd = md.indexOf('\n', start)
  const afterHead = headEnd < 0 ? md.length : headEnd + 1
  const next = md.slice(afterHead).search(/^## /m)
  const bodyEnd = next < 0 ? md.length : afterHead + next
  const before = md.slice(0, afterHead)
  const body = md.slice(afterHead, bodyEnd)
  const after = md.slice(bodyEnd)
  const figure = body.match(/<figure class="artics">[\s\S]*?<\/figure>/)
  if (figure && figure.index != null) {
    const wrapped = `${body.slice(0, figure.index)}<div class="vt" data-vt="main">\n${figure[0]}\n</div>${body.slice(figure.index + figure[0].length)}`
    return { changed: true, reason: 'wrap', md: `${before}${wrapped}${after}` }
  }
  const injected = `\n<div class="vt" data-vt="main">\n</div>\n\n${body.replace(/^\n*/, '')}`
  return { changed: true, reason: 'empty', md: `${before}${injected}${after}` }
}

async function main() {
  const slugs = resolveSlugs(process.argv.slice(2))
  if (!slugs.length) {
    throw new Error('请指定课 slug，或加 --all')
  }
  let changed = 0
  for (const slug of slugs) {
    const path = lessonMdPath(slug)
    const md = await readFile(path, 'utf8')
    const result = insertIntoMarkdown(md)
    if (result.changed) {
      await writeFile(path, result.md)
      changed += 1
    }
    console.log(`  ${result.reason.padEnd(8)} ${slug}`)
  }
  console.log(`\ninsert ${changed}/${slugs.length}`)
}

if (import.meta.main) {
  await main()
}
