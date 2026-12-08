import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import { phonesFromIpa } from '../../src/mouth/phones'
import { MouthLessonSchema, noteLength, type MouthLesson, type MouthWord } from '../../src/mouth/schema'
import {
  DATA,
  PROMPT_FILE,
  ROOT,
  extractLesson,
  lessonJsonPath,
  resolveSlugs,
  toPayload,
  type LessonExtract,
  type PlanPayload,
} from './extract'

const CACHE = join(ROOT, '.cache/mouth')
const TIMEOUT_MS = 60_000
const MAX_TOKENS = 900
const CONCURRENCY = 2
const NOTE_MAX = 30

const AiPickSchema = z.object({
  sounds: z.array(z.object({
    sym: z.string().min(1),
    note: z.string().min(1),
  })),
  words: z.array(z.object({
    word: z.string().min(1),
    focus: z.number().int().nonnegative(),
    note: z.string().min(1),
  })),
  pairs: z.array(z.tuple([z.string().min(1), z.string().min(1)])).default([]),
})

export type AiPick = z.infer<typeof AiPickSchema>

interface Usage {
  prompt_tokens?: number
  completion_tokens?: number
}

function sha1(text: string) {
  return createHash('sha1').update(text).digest('hex')
}

export function promptVersion(prompt: string) {
  return prompt.match(/^#\s*(\S+)/)?.[1] ?? 'v1'
}

export function payloadHash(promptVer: string, model: string, payload: PlanPayload) {
  return sha1(`${promptVer}\n${model}\n${JSON.stringify(payload)}`)
}

function parseJsonObject(text: string): unknown {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) {
    throw new Error('没有 JSON 对象')
  }
  return JSON.parse(text.slice(start, end + 1)) as unknown
}

export function validatePick(pick: AiPick, extract: LessonExtract): string[] {
  const errors: string[] = []
  const targetSet = new Set(extract.targets)
  const got = pick.sounds.map(s => s.sym)
  if (got.length !== extract.targets.length || got.some((sym, i) => sym !== extract.targets[i])) {
    errors.push(`sounds 必须和 targets 一致：${extract.targets.join(' ')}`)
  }
  const byWord = new Map(extract.candidates.map(c => [c.word, c]))
  if (pick.words.length < 2 || pick.words.length > 6) {
    errors.push(`words 数量应在 2～6，实际 ${pick.words.length}`)
  }
  const chosen = new Set<string>()
  for (const word of pick.words) {
    const key = word.word.trim().toLowerCase()
    const cand = byWord.get(key)
    if (!cand) {
      errors.push(`${key} 不在候选词里`)
      continue
    }
    chosen.add(key)
    const phone = cand.phones[word.focus]
    if (!phone || !targetSet.has(phone)) {
      errors.push(`${key} focus=${word.focus} 不是目标音`)
    }
    if (noteLength(word.note) > NOTE_MAX) {
      errors.push(`${key} note 超过 ${NOTE_MAX} 字`)
    }
  }
  for (const sound of pick.sounds) {
    if (noteLength(sound.note) > NOTE_MAX) {
      errors.push(`${sound.sym} note 超过 ${NOTE_MAX} 字`)
    }
  }
  for (const [a, b] of pick.pairs) {
    if (!chosen.has(a.trim().toLowerCase()) || !chosen.has(b.trim().toLowerCase())) {
      errors.push(`pairs 含未入选的词：${a} / ${b}`)
    }
  }
  return errors
}

export function assembleLesson(
  extract: LessonExtract,
  pick: AiPick,
  source: MouthLesson['source'],
): MouthLesson {
  const byWord = new Map(extract.candidates.map(c => [c.word, c]))
  const words: MouthWord[] = pick.words.map((item) => {
    const cand = byWord.get(item.word.trim().toLowerCase())
    if (!cand) {
      throw new Error(`回填失败：${item.word}`)
    }
    const { phones } = phonesFromIpa(cand.ipa, cand.word)
    return {
      word: cand.word,
      ipa: cand.ipa,
      phones: phones.map(p => [p.sym, p.w] as [string, number]),
      focus: item.focus,
      note: item.note.trim(),
    }
  })
  return MouthLessonSchema.parse({
    version: 1,
    lesson: extract.lesson,
    reviewed: false,
    source,
    blocks: [{
      id: 'main',
      sounds: extract.targets.map((sym) => {
        const note = pick.sounds.find(s => s.sym === sym)?.note.trim() ?? ''
        return { sym, note }
      }),
      words,
      pairs: pick.pairs.map(([a, b]) => [a.trim().toLowerCase(), b.trim().toLowerCase()]),
    }],
  })
}

async function readExisting(slug: string): Promise<MouthLesson | null> {
  try {
    return MouthLessonSchema.parse(JSON.parse(await readFile(lessonJsonPath(slug), 'utf8')))
  }
  catch {
    return null
  }
}

function env() {
  const base = process.env.AUDIT_AI_BASE_URL?.replace(/\/$/, '')
  const key = process.env.AUDIT_AI_KEY
  const model = process.env.AUDIO_AI_MODEL
  if (!base || !key || !model) {
    throw new Error('缺少 AUDIT_AI_BASE_URL / AUDIT_AI_KEY / AUDIO_AI_MODEL')
  }
  return { base, key, model }
}

async function sleep(ms: number) {
  await new Promise(resolve => setTimeout(resolve, ms))
}

async function chat(system: string, user: string, model: string, key: string, base: string) {
  const url = `${base}/chat/completions`
  const body = {
    model,
    temperature: 0.2,
    max_tokens: MAX_TOKENS,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
  }
  let last = 'AI 请求失败'
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt > 0) {
      await sleep(1000 * 2 ** (attempt - 1))
    }
    let res: Response
    try {
      res = await fetch(url, {
        method: 'POST',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      })
    }
    catch (error) {
      last = error instanceof Error ? error.message : '网络错误'
      continue
    }
    if (res.ok) {
      const json = await res.json() as {
        choices?: { message?: { content?: string } }[]
        usage?: Usage
      }
      const text = json.choices?.[0]?.message?.content ?? ''
      return { text, usage: json.usage ?? {} }
    }
    last = `AI 请求失败：${res.status}`
    if (res.status < 500 && res.status !== 429) {
      throw new Error(last)
    }
  }
  throw new Error(last)
}

async function cacheWrite(hash: string, payload: unknown, text: string, usage: Usage) {
  await mkdir(CACHE, { recursive: true })
  await writeFile(join(CACHE, `${hash}.json`), `${JSON.stringify({ payload, text, usage }, null, 2)}\n`)
}

async function mapPool<T, R>(items: T[], n: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = Array.from({ length: items.length })
  let i = 0
  async function worker() {
    while (i < items.length) {
      const idx = i++
      out[idx] = await fn(items[idx]!)
    }
  }
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, () => worker()))
  return out
}

interface PlanResult {
  slug: string
  status: 'ok' | 'skip' | 'fail'
  hash: string
  detail?: string
  inTok: number
  outTok: number
}

function userMessage(prompt: string, payload: PlanPayload, extra?: string) {
  const body = `${prompt.trim()}\n\n${JSON.stringify(payload, null, 2)}`
  return extra ? `${body}\n\n上次输出不合格：${extra}\n请只输出修正后的 JSON。` : body
}

async function planOne(
  slug: string,
  prompt: string,
  promptVer: string,
  opts: { force: boolean, dryRun: boolean, model: string, key: string, base: string },
): Promise<PlanResult> {
  const extract = await extractLesson(slug)
  const payload = toPayload(extract)
  const hash = payloadHash(promptVer, opts.model, payload)
  const existing = await readExisting(slug)
  if (existing?.reviewed && !opts.force) {
    return { slug, status: 'skip', hash, detail: 'reviewed', inTok: 0, outTok: 0 }
  }
  if (existing?.source.hash === hash && !opts.force) {
    return { slug, status: 'skip', hash, detail: 'hash', inTok: 0, outTok: 0 }
  }
  if (extract.warnings.length) {
    for (const warning of extract.warnings) {
      console.warn(`  ${slug}: ${warning}`)
    }
  }
  if (opts.dryRun) {
    const chars = JSON.stringify(payload).length + prompt.length
    return { slug, status: 'ok', hash, detail: `dry-run ~${chars} chars, ${extract.candidates.length} words`, inTok: 0, outTok: 0 }
  }

  let inTok = 0
  let outTok = 0
  let lastErrors = ''
  for (let round = 0; round < 2; round++) {
    const { text, usage } = await chat(prompt, userMessage(prompt, payload, lastErrors || undefined), opts.model, opts.key, opts.base)
    inTok += usage.prompt_tokens ?? 0
    outTok += usage.completion_tokens ?? 0
    await cacheWrite(hash, payload, text, usage)
    let pick: AiPick
    try {
      pick = AiPickSchema.parse(parseJsonObject(text))
      pick = {
        ...pick,
        words: pick.words.map(w => ({ ...w, word: w.word.trim().toLowerCase() })),
      }
    }
    catch (error) {
      lastErrors = error instanceof Error ? error.message : 'JSON 无效'
      continue
    }
    const errors = validatePick(pick, extract)
    if (errors.length) {
      lastErrors = errors.join('；')
      continue
    }
    const lesson = assembleLesson(extract, pick, { hash, model: opts.model, prompt: promptVer })
    const dest = lessonJsonPath(slug)
    await mkdir(dirname(dest), { recursive: true })
    await writeFile(dest, `${JSON.stringify(lesson, null, 2)}\n`)
    return { slug, status: 'ok', hash, inTok, outTok }
  }
  return { slug, status: 'fail', hash, detail: lastErrors, inTok, outTok }
}

async function main() {
  const argv = process.argv.slice(2)
  const force = argv.includes('--force')
  const dryRun = argv.includes('--dry-run')
  const slugs = resolveSlugs(argv)
  if (!slugs.length) {
    throw new Error('请指定课 slug，或加 --all')
  }
  const prompt = await readFile(PROMPT_FILE, 'utf8')
  const promptVer = promptVersion(prompt)
  const { base, key, model } = dryRun
    ? { base: '', key: '', model: process.env.AUDIO_AI_MODEL || 'dry-run' }
    : env()
  console.log(`${dryRun ? 'dry-run' : 'plan'} ${slugs.length} 课  model=${dryRun ? model : process.env.AUDIO_AI_MODEL}  prompt=${promptVer}`)
  const results = await mapPool(slugs, dryRun ? slugs.length : CONCURRENCY, slug =>
    planOne(slug, prompt, promptVer, { force, dryRun, model, key, base }))
  let inTok = 0
  let outTok = 0
  for (const result of results) {
    inTok += result.inTok
    outTok += result.outTok
    const extra = result.detail ? `  ${result.detail}` : ''
    console.log(`  ${result.status.padEnd(4)} ${result.slug}${extra}`)
  }
  const failed = results.filter(r => r.status === 'fail')
  console.log(`\nin=${inTok}  out=${outTok}  ok=${results.filter(r => r.status === 'ok').length}  skip=${results.filter(r => r.status === 'skip').length}  fail=${failed.length}`)
  console.log(`json → ${DATA}`)
  if (failed.length) {
    process.exitCode = 1
  }
}

if (import.meta.main) {
  await main()
}
