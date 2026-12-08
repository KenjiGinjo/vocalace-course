// 对应 vocalace app/web/src/lib/mouth/phones.ts
import type { Phone } from 'vocal-tract-viz/en-us'
import { hasSound, SOUND } from 'vocal-tract-viz/en-us'
import { mergeRVowels, normalizePracticeIpa, stripIpaSlashes, tokenizeIpa } from './ipa'
import { defaultWeight, WEIGHT_OVERRIDE } from './weights'

export interface PhonesFromIpa {
  phones: Phone[]
  unknown: string[]
}

const GLIDES = new Set(['j', 'w', 'r'])

/**
 * American /l/ is dark (ɫ) when nothing vowel-like follows it in the word: ball, feel, milk, little.
 * Before a vowel or glide (leg, yellow, million) it stays light. A lone /l/ is the catalog sound, left as is.
 */
function darkenFinalL(syms: string[]): string[] {
  if (syms.length < 2) {
    return syms
  }
  return syms.map((sym, i) => {
    if (sym !== 'l') {
      return sym
    }
    const next = syms[i + 1]
    if (next === undefined) {
      return 'ɫ'
    }
    return SOUND[next]?.t === 'v' || GLIDES.has(next) ? sym : 'ɫ'
  })
}

/** Full phone string for a word animation. Does not unique — repeats stay. */
export function phonesFromIpa(usIpa: string, word?: string): PhonesFromIpa {
  const tokens = mergeRVowels(tokenizeIpa(stripIpaSlashes(usIpa)))
  const syms: string[] = []
  const unknown: string[] = []
  for (const token of tokens) {
    const sym = normalizePracticeIpa(token)
    if (!sym) {
      continue
    }
    if (hasSound(sym)) {
      syms.push(sym)
      continue
    }
    unknown.push(token)
  }
  const phones: Phone[] = darkenFinalL(syms).map(sym => ({ sym, w: defaultWeight(sym) }))
  const key = word?.trim().toLowerCase()
  const override = key ? WEIGHT_OVERRIDE[key] : undefined
  if (override && override.length === phones.length) {
    return {
      phones: phones.map((phone, index) => ({ ...phone, w: override[index]! })),
      unknown,
    }
  }
  return { phones, unknown }
}
