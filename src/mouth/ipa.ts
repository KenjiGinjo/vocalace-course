// 对应 vocalace features/utility/src/lexicon-phoneme.ts tokenizeIpa
// + app/web/src/lib/learn-ipa-steps.ts mergeRVowels
// + app/web/src/lib/phonetics-data.ts stripIpaSlashes / normalizePracticeIpa
import { hasSound } from 'vocal-tract-viz/en-us'

const MULTI = ['ɝː', 'eɪr', 'eɪ', 'aɪ', 'ɔɪ', 'aʊ', 'oʊ', 'iː', 'uː', 'ɑː', 'ɔː', 'tʃ', 'dʒ', 't̬']
const R_VOWELS = new Set(['ɑːr', 'ɔːr', 'ɪr', 'er', 'ʊr'])

const PRACTICE_IPA_ALIAS: Record<string, string> = {
  ɛ: 'e',
  ɝ: 'ɝː',
  ɑ: 'ɑː',
  ɔ: 'ɑː',
  ɔː: 'ɑː',
  ɾ: 't̬',
  g: 'ɡ',
  l̩: 'l',
  m̩: 'm',
  n̩: 'n',
  eɪr: 'er',
}

export function stripIpaSlashes(ipa: string) {
  return ipa.replace(/^\//, '').replace(/\/$/, '')
}

export function tokenizeIpa(raw: string) {
  const s = raw.replace(/[ˈˌ.\s]/g, '')
  const out: string[] = []
  let i = 0
  while (i < s.length) {
    const rest = s.slice(i)
    const hit = MULTI.find(item => rest.startsWith(item))
    if (hit) {
      out.push(hit)
      i += hit.length
      continue
    }
    out.push(s[i]!)
    i += 1
  }
  return out
}

export function mergeRVowels(tokens: string[]) {
  const out: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    const a = tokens[i]!
    const b = tokens[i + 1]
    const merged = b ? `${a}${b}` : ''
    if (b && R_VOWELS.has(merged) && hasSound(normalizePracticeIpa(merged))) {
      out.push(merged)
      i += 1
      continue
    }
    out.push(a)
  }
  return out
}

export function normalizePracticeIpa(ipa: string): string {
  const stripped = stripIpaSlashes(ipa.trim())
  if (!stripped) {
    return ''
  }
  return PRACTICE_IPA_ALIAS[stripped] ?? stripped
}
