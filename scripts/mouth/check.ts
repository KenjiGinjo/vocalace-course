import { access, readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { hasSound, slugOf } from 'vocal-tract-viz/en-us'
import { LESSON_SOUNDS } from '../../src/mouth/lessons'
import { phonesFromIpa } from '../../src/mouth/phones'
import { MouthLessonSchema, wordPaths, type MouthLesson } from '../../src/mouth/schema'
import { DATA, ROOT, lessonMdPath, listJsonFiles, resolveSlugs } from './extract'

const PUBLIC = join(ROOT, 'public')

async function exists(path: string) {
  try {
    await access(path)
    return true
  }
  catch {
    return false
  }
}

function publicFile(urlPath: string) {
  return join(PUBLIC, urlPath.replace(/^\//, ''))
}

function vtIds(md: string): string[] {
  return [...md.matchAll(/\bdata-vt="([^"]+)"/g)].map(m => m[1]!)
}

async function checkLesson(file: string, strict: boolean): Promise<{ errors: string[], warnings: string[] }> {
  const errors: string[] = []
  const warnings: string[] = []
  const rel = relative(DATA, file).replaceAll('\\', '/').replace(/\.json$/, '')
  let lesson: MouthLesson
  try {
    lesson = MouthLessonSchema.parse(JSON.parse(await readFile(file, 'utf8')))
  }
  catch (error) {
    return { errors: [`${rel} schema：${error instanceof Error ? error.message : error}`], warnings }
  }
  if (lesson.lesson !== rel) {
    errors.push(`${rel} lesson 字段是 ${lesson.lesson}`)
  }
  if (!LESSON_SOUNDS[lesson.lesson]) {
    errors.push(`${rel} 不在课表里`)
  }
  if (!lesson.reviewed) {
    warnings.push(`${rel} 未审核`)
  }
  const ids = new Set<string>()
  for (const block of lesson.blocks) {
    if (ids.has(block.id)) {
      errors.push(`${rel} 重复 block id ${block.id}`)
    }
    ids.add(block.id)
    for (const sound of block.sounds) {
      if (!hasSound(sound.sym)) {
        errors.push(`${rel} 未知音 ${sound.sym}`)
        continue
      }
      const slug = slugOf(sound.sym)
      for (const ext of ['mp3', 'svg', 'json'] as const) {
        const path = publicFile(`/phonetics/sounds/${slug}/mouth.${ext}`)
        if (!await exists(path)) {
          errors.push(`${rel} 缺单音素材 ${slug}/mouth.${ext}`)
        }
      }
    }
    for (const word of block.words) {
      const { phones, unknown } = phonesFromIpa(word.ipa, word.word)
      if (unknown.length) {
        errors.push(`${rel} ${word.word} 未知音 ${unknown.join(' ')}`)
      }
      const got = word.phones.map(([sym]) => sym)
      const expected = phones.map(p => p.sym)
      if (got.join(' ') !== expected.join(' ')) {
        errors.push(`${rel} ${word.word} phones 与 IPA 不符`)
      }
      if (word.focus < 0 || word.focus >= word.phones.length) {
        errors.push(`${rel} ${word.word} focus 越界`)
      }
      const paths = wordPaths(word.word)
      for (const filePath of Object.values(paths)) {
        if (!await exists(publicFile(filePath))) {
          errors.push(`${rel} 缺单词素材 ${word.word}${filePath.slice(filePath.lastIndexOf('/'))}`)
        }
      }
    }
    const chosen = new Set(block.words.map(w => w.word))
    for (const [a, b] of block.pairs) {
      if (!chosen.has(a) || !chosen.has(b)) {
        errors.push(`${rel} pairs 含未入选的词 ${a}/${b}`)
      }
    }
  }
  try {
    const md = await readFile(lessonMdPath(lesson.lesson), 'utf8')
    const vt = vtIds(md)
    const want = lesson.blocks.map(b => b.id)
    if (vt.join() !== want.join()) {
      errors.push(`${rel} data-vt=${vt.join(',') || '∅'} 对不上 blocks=${want.join(',')}`)
    }
  }
  catch {
    errors.push(`${rel} 找不到课文`)
  }
  if (strict) {
    return { errors: [...errors, ...warnings], warnings: [] }
  }
  return { errors, warnings }
}

async function wordDirs(): Promise<string[]> {
  try {
    return (await readdir(join(PUBLIC, 'phonetics/words'), { withFileTypes: true }))
      .filter(e => e.isDirectory())
      .map(e => e.name)
  }
  catch {
    return []
  }
}

async function main() {
  const argv = process.argv.slice(2)
  const strict = argv.includes('--strict')
  const filter = resolveSlugs(argv)
  const files = await listJsonFiles(DATA)
  const selected = filter.length
    ? files.filter((file) => {
        const rel = relative(DATA, file).replaceAll('\\', '/').replace(/\.json$/, '')
        return filter.includes(rel)
      })
    : files
  if (!selected.length) {
    throw new Error('没有课 JSON')
  }
  const errors: string[] = []
  const warnings: string[] = []
  const used = new Set<string>()
  for (const file of selected) {
    const result = await checkLesson(file, strict)
    errors.push(...result.errors)
    warnings.push(...result.warnings)
    const lesson = MouthLessonSchema.safeParse(JSON.parse(await readFile(file, 'utf8')))
    if (lesson.success) {
      for (const block of lesson.data.blocks) {
        for (const word of block.words) {
          used.add(word.word)
        }
      }
    }
  }
  if (!filter.length) {
    for (const dir of await wordDirs()) {
      if (!used.has(dir)) {
        errors.push(`未引用的词目录 ${dir}`)
      }
    }
  }
  for (const warning of warnings) {
    console.warn(`warn  ${warning}`)
  }
  for (const error of errors) {
    console.error(`fail  ${error}`)
  }
  console.log(`check ${selected.length} 课  error=${errors.length}  warn=${warnings.length}`)
  if (errors.length) {
    process.exitCode = 1
  }
}

if (import.meta.main) {
  await main()
}
