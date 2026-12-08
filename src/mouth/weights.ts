// 对应 vocalace app/web/src/lib/mouth/weights.ts
import { SOUND } from 'vocal-tract-viz/en-us'

/** Default share of a word's speech this sound takes. Override per word in WEIGHT_OVERRIDE. */
export function defaultWeight(sym: string): number {
  const a = SOUND[sym]
  if (!a) {
    return 1
  }
  if (a.t === 'v') {
    if (a.g || sym.includes('ː')) {
      return 1.4
    }
    if (sym === 'ɚ') {
      return 1.3
    }
    if (sym === 'ə' || sym === 'i') {
      return 1
    }
    return 1.1
  }
  switch (a.m) {
    case 'plosive':
      return a.p === 'bilabial' && a.vd === 1 ? 0.5 : 0.6
    case 'affricate':
      return 1
    case 'flap':
      return 0.6
    case 'fricative':
      return sym === 'h' ? 0.8 : 1
    case 'nasal':
      return 0.9
    case 'lateral':
      return 0.9
    default:
      return 0.8
  }
}

/** word (lowercase) → per-phone weights, same length as phonesFromIpa. */
export const WEIGHT_OVERRIDE: Record<string, readonly number[]> = {}
