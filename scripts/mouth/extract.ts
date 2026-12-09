import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { phonesFromIpa } from '../../src/mouth/phones'
import { LESSON_SOUNDS } from '../../src/mouth/lessons'

export const ROOT = join(import.meta.dir, '../..')
export const DOCS = join(ROOT, 'src/content/docs')
export const DATA = join(ROOT, 'src/data/mouth')
export const PROMPT_FILE = join(import.meta.dir, 'prompt.md')

export interface Candidate {
  word: string
  ipa: string
  phones: string[]
}

export interface LessonExtract {
  lesson: string
  targets: readonly string[]
  mouthSection: string
  candidates: Candidate[]
  warnings: string[]
}

export interface PlanPayload {
  lesson: string
  targets: readonly string[]
  mouthSection: string
  candidates: Candidate[]
}

const LINK_RE = /\*{0,2}([a-z][a-z']*)\*{0,2}\s*\[🔊\]\(\/audio\/words\/([a-z']+)\.mp3\)/gi
const IPA_CELL = /^\/(?!audio)[^/\s]+\/$/

export function lessonMdPath(slug: string) {
  return join(DOCS, `${slug}.md`)
}

export function lessonJsonPath(slug: string) {
  return join(DATA, `${slug}.json`)
}

export function sectionBetween(md: string, heading: string): string {
  const start = md.search(new RegExp(`^## ${heading}\\s*$`, 'm'))
  if (start < 0) {
    return ''
  }
  const from = md.indexOf('\n', start)
  const rest = from < 0 ? '' : md.slice(from + 1)
  const next = rest.search(/^## /m)
  return (next < 0 ? rest : rest.slice(0, next)).trim()
}

function cellsOf(line: string): string[] | null {
  const trimmed = line.trim()
  if (!trimmed.startsWith('|')) {
    return null
  }
  const parts = trimmed.split('|')
  const inner = parts.slice(1, parts.at(-1)?.trim() === '' ? -1 : undefined)
  return inner.map(cell => cell.trim())
}

function wordFromCell(cell: string): string | null {
  LINK_RE.lastIndex = 0
  const match = LINK_RE.exec(cell)
  return match ? match[2]!.toLowerCase() : null
}

function pairsFromLine(line: string): { word: string, ipa: string }[] {
  const out: { word: string, ipa: string }[] = []
  const cells = cellsOf(line)
  if (cells && cells.length >= 3 && !cells.every(cell => /^[-:]+$/.test(cell))) {
    for (let i = 0; i < cells.length; i++) {
      const word = wordFromCell(cells[i]!)
      if (!word) {
        continue
      }
      const ipaCell = cells.slice(i + 1).find(cell => IPA_CELL.test(cell))
      if (ipaCell) {
        out.push({ word, ipa: ipaCell })
      }
    }
    if (out.length) {
      return out
    }
  }
  LINK_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = LINK_RE.exec(line))) {
    const word = match[2]!.toLowerCase()
    const after = line.slice(match.index + match[0].length)
    const ipa = after.match(/^\s*(\/(?!audio)[^/\s]+\/)/)?.[1]
      ?? after.match(/(\/(?!audio)[^/\s]+\/)/)?.[1]
    if (ipa) {
      out.push({ word, ipa })
    }
  }
  return out
}

export function parseContrastWords(section: string): { word: string, ipa: string }[] {
  const seen = new Set<string>()
  const out: { word: string, ipa: string }[] = []
  for (const line of section.split('\n')) {
    for (const pair of pairsFromLine(line)) {
      if (seen.has(pair.word)) {
        continue
      }
      seen.add(pair.word)
      out.push(pair)
    }
  }
  return out
}

export function extractFromMarkdown(slug: string, md: string): LessonExtract {
  const targets = LESSON_SOUNDS[slug]
  if (!targets) {
    throw new Error(`不在课表里：${slug}`)
  }
  const warnings: string[] = []
  const mouthSection = sectionBetween(md, '口型')
  const contrast = sectionBetween(md, '对比词')
  const candidates: Candidate[] = []
  for (const { word, ipa } of parseContrastWords(contrast)) {
    const { phones, unknown } = phonesFromIpa(ipa, word)
    if (unknown.length) {
      warnings.push(`${word} ${ipa} 有未知音：${unknown.join(' ')}`)
      continue
    }
    if (!phones.length) {
      warnings.push(`${word} ${ipa} 拆不出音`)
      continue
    }
    candidates.push({ word, ipa, phones: phones.map(p => p.sym) })
  }
  return { lesson: slug, targets, mouthSection, candidates, warnings }
}

export function toPayload(extract: LessonExtract): PlanPayload {
  return {
    lesson: extract.lesson,
    targets: extract.targets,
    mouthSection: extract.mouthSection,
    candidates: extract.candidates,
  }
}

export async function extractLesson(slug: string): Promise<LessonExtract> {
  const md = await readFile(lessonMdPath(slug), 'utf8')
  return extractFromMarkdown(slug, md)
}

export function resolveSlugs(args: string[]): string[] {
  const keys = Object.keys(LESSON_SOUNDS)
  const flags = new Set(args.filter(a => a.startsWith('--')))
  const rest = args.filter(a => !a.startsWith('--'))
  if (flags.has('--all')) {
    return keys
  }
  const out: string[] = []
  for (const arg of rest) {
    const slug = arg.replace(/^\/+|\/+$/g, '')
    if (LESSON_SOUNDS[slug]) {
      out.push(slug)
      continue
    }
    const hits = keys.filter(key =>
      key === slug || key.startsWith(`${slug}/`) || key.endsWith(`/${slug}`),
    )
    if (!hits.length) {
      throw new Error(`没有匹配的课：${arg}`)
    }
    out.push(...hits)
  }
  return [...new Set(out)]
}

export async function listJsonFiles(dir: string): Promise<string[]> {
  const out: string[] = []
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  }
  catch {
    return []
  }
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...await listJsonFiles(path))
    }
    else if (entry.name.endsWith('.json')) {
      out.push(path)
    }
  }
  return out
}
