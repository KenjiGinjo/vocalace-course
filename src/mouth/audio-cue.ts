// 对应 vocalace app/web/src/lib/mouth/clip-audio.ts mouthAudioCue

/** Clip time `t` (ms) → Web Audio start `when` (ctx seconds) and buffer `offset`. */
export function mouthAudioCue(t: number, snd: number, rate: number, now: number) {
  const safeRate = rate > 0 ? rate : 1
  if (t >= snd) {
    return { when: now, offset: Math.max(0, (t - snd) / 1000) }
  }
  return { when: now + (snd - t) / 1000 / safeRate, offset: 0 }
}
