import { describe, expect, test } from 'bun:test'
import { extractLesson, resolveSlugs } from './extract'
import { insertIntoMarkdown } from './insert'
import { assembleLesson, validatePick, type AiPick } from './plan'

describe('extract', () => {
  test('th-s 对比词表', async () => {
    const got = await extractLesson('1-phonetics/1-5/th-s')
    expect(got.targets).toEqual(['θ', 's'])
    expect(got.candidates.map(c => c.word)).toEqual(['think', 'sink', 'three', 'mouth', 'thank'])
    expect(got.candidates[0]).toEqual({ word: 'think', ipa: '/θɪŋk/', phones: ['θ', 'ɪ', 'ŋ', 'k'] })
    expect(got.warnings).toEqual([])
    expect(got.mouthSection).toContain('舌尖轻贴上齿背')
  })

  test('th-d 同行 IPA', async () => {
    const got = await extractLesson('1-phonetics/1-5/th-d')
    expect(got.candidates.map(c => c.word)).toEqual([
      'this', 'that', 'the', 'mother', 'those', 'though', 'dough',
    ])
    expect(got.candidates.find(c => c.word === 'though')).toEqual({
      word: 'though',
      ipa: '/ðoʊ/',
      phones: ['ð', 'oʊ'],
    })
  })

  test('l-r 把 ɔː 收成 ɑː', async () => {
    const got = await extractLesson('1-phonetics/1-5/l-r')
    expect(got.warnings).toEqual([])
    expect(got.candidates.map(c => c.word)).toEqual(['light', 'right', 'long', 'wrong', 'lock', 'rock'])
    expect(got.candidates.find(c => c.word === 'long')?.phones).toEqual(['l', 'ɑː', 'ŋ'])
  })

  test('对照表两列都收，加粗词名也能认', async () => {
    const pair = await extractLesson('1-phonetics/1-1/i-vs-ih')
    expect(pair.warnings).toEqual([])
    expect(pair.candidates.map(c => c.word)).toEqual([
      'see', 'sit', 'sheep', 'ship', 'tea', 'six', 'seat',
    ])
    const bold = await extractLesson('1-phonetics/1-1/u-vs-uu')
    expect(bold.warnings).toEqual([])
    expect(bold.candidates.map(c => c.word)).toEqual(['book', 'look', 'good', 'food', 'too', 'blue'])
    const air = await extractLesson('1-phonetics/1-4/air')
    expect(air.candidates.find(c => c.word === 'hair')?.phones).toEqual(['h', 'er'])
  })

  test('resolveSlugs 前缀', () => {
    const slugs = resolveSlugs(['1-phonetics/1-5'])
    expect(slugs).toContain('1-phonetics/1-5/th-s')
    expect(slugs).toContain('1-phonetics/1-5/ptk')
    expect(slugs).toContain('1-phonetics/1-5/dark-l')
    expect(slugs).toHaveLength(11)
  })
})

describe('insert', () => {
  test('包住 figure', () => {
    const md = '## 口型\n\n<figure class="artics">\nimg\n</figure>\n\n## 对比词\n'
    const got = insertIntoMarkdown(md)
    expect(got.changed).toBe(true)
    expect(got.reason).toBe('wrap')
    expect(got.md).toContain('<div class="vt" data-vt="main">\n<figure class="artics">')
    expect(got.md).toContain('</figure>\n</div>')
  })

  test('没有 figure 插空占位', () => {
    const md = '## 口型\n\n纸或手背。\n\n## 对比词\n'
    const got = insertIntoMarkdown(md)
    expect(got.reason).toBe('empty')
    expect(got.md).toContain('## 口型\n\n<div class="vt" data-vt="main">\n</div>\n\n纸或手背。')
  })

  test('已经有 data-vt 就跳过', () => {
    const md = '## 口型\n\n<div class="vt" data-vt="main">\n<figure class="artics">x</figure>\n</div>\n'
    expect(insertIntoMarkdown(md)).toEqual({ changed: false, reason: 'already', md })
  })
})

describe('plan validate', () => {
  test('回填 phones 并拦住错误 focus', async () => {
    const extract = await extractLesson('1-phonetics/1-5/th-s')
    const bad: AiPick = {
      sounds: [
        { sym: 'θ', note: '舌尖贴齿' },
        { sym: 's', note: '舌尖不碰齿' },
      ],
      words: [
        { word: 'think', focus: 1, note: '错的 focus' },
        { word: 'sink', focus: 0, note: '这是 s' },
      ],
      pairs: [['think', 'sink']],
    }
    expect(validatePick(bad, extract).some(e => e.includes('focus'))).toBe(true)
    const good: AiPick = {
      ...bad,
      words: [
        { word: 'think', focus: 0, note: '开头舌尖先到牙齿' },
        { word: 'sink', focus: 0, note: '舌尖不碰牙齿' },
      ],
    }
    expect(validatePick(good, extract)).toEqual([])
    const lesson = assembleLesson(extract, good, { hash: 't', model: 't', prompt: 'v1' })
    expect(lesson.blocks[0]!.words[0]!.phones.map(([s]) => s)).toEqual(['θ', 'ɪ', 'ŋ', 'k'])
  })
})
