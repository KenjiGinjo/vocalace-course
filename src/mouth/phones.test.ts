import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { hasSound, slugOf, SOUND } from 'vocal-tract-viz/en-us'
import ths from '../data/mouth/1-phonetics/1-5/th-s.json'
import { LESSON_SOUNDS } from './lessons'
import { phonesFromIpa } from './phones'

describe('phonesFromIpa', () => {
  test('keeps repeats and catalog r-vowels', () => {
    expect(phonesFromIpa('/ˈbet̬ɚ/').phones.map(p => p.sym)).toEqual(['b', 'e', 't̬', 'ɚ'])
    expect(phonesFromIpa('/θruː/').phones.map(p => p.sym)).toEqual(['θ', 'r', 'uː'])
    expect(phonesFromIpa('/huː/').phones.map(p => p.sym)).toEqual(['h', 'uː'])
    expect(phonesFromIpa('/ˈskedʒuːl/').phones.map(p => p.sym)).toEqual(['s', 'k', 'e', 'dʒ', 'uː', 'ɫ'])
    expect(phonesFromIpa('/bəˈnænə/').phones.map(p => p.sym)).toEqual(['b', 'ə', 'n', 'æ', 'n', 'ə'])
    expect(phonesFromIpa('/mɔːr/').phones.map(p => p.sym)).toEqual(['m', 'ɔːr'])
    expect(phonesFromIpa('/heɪr/').phones.map(p => p.sym)).toEqual(['h', 'er'])
    expect(phonesFromIpa('/lɔːŋ/', 'long').phones.map(p => p.sym)).toEqual(['l', 'ɑː', 'ŋ'])
  })

  test('dark ɫ when no vowel or glide follows, light l otherwise', () => {
    const syms = (ipa: string) => phonesFromIpa(ipa).phones.map(p => p.sym)
    expect(syms('/bɑːl/')).toEqual(['b', 'ɑː', 'ɫ'])
    expect(syms('/mɪlk/')).toEqual(['m', 'ɪ', 'ɫ', 'k'])
    expect(syms('/leg/')).toEqual(['l', 'e', 'ɡ'])
    expect(syms('/ˈjel.oʊ/')).toEqual(['j', 'e', 'l', 'oʊ'])
    expect(syms('/l/')).toEqual(['l'])
  })

  test('does not unique repeated phones', () => {
    const steps = phonesFromIpa('/ˌæn.θrəˈpɑː.lə.dʒɪst/').phones.map(p => p.sym)
    expect(steps.filter(s => s === 'ə').length).toBeGreaterThan(1)
  })

  test('every chart sound is a known phone', () => {
    for (const sym of Object.keys(SOUND)) {
      const { phones, unknown } = phonesFromIpa(`/${sym}/`)
      expect(unknown).toEqual([])
      expect(phones.map(p => p.sym)).toEqual([sym])
    }
  })
})

describe('lessons', () => {
  test('every target is in SOUND', () => {
    for (const [slug, syms] of Object.entries(LESSON_SOUNDS)) {
      expect(syms.length).toBeGreaterThan(0)
      for (const sym of syms) {
        expect(hasSound(sym), `${slug} ${sym}`).toBe(true)
      }
    }
  })
})

describe('slugOf', () => {
  test('maps every chart sound onto a sounds folder', () => {
    const folders = new Set(readdirSync(join(import.meta.dir, '../../public/phonetics/sounds')))
    for (const sym of Object.keys(SOUND)) {
      expect(folders.has(slugOf(sym)), `${sym} → ${slugOf(sym)}`).toBe(true)
    }
  })
})

describe('th-s lesson data', () => {
  test('phones match phonesFromIpa', () => {
    for (const word of ths.blocks[0]!.words) {
      const { phones, unknown } = phonesFromIpa(word.ipa, word.word)
      expect(unknown).toEqual([])
      expect(phones.map(p => [p.sym, p.w])).toEqual(word.phones)
    }
  })
})
