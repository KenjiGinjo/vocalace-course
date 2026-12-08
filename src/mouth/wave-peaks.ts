// 对应 vocalace app/web/src/lib/mouth/wave-peaks.ts
export const WAVE_BAR_W = 3
export const WAVE_BAR_GAP = 2

export function waveColumns(width: number): number {
  return Math.floor((width + WAVE_BAR_GAP) / (WAVE_BAR_W + WAVE_BAR_GAP))
}

/** Loudest sample in each bar's time slice; sqrt-normalized so quiet parts stay visible. */
export function wavePeaks(
  data: Float32Array,
  sampleRate: number,
  n: number,
  timeOf: (p: number) => number,
  offsetMs: number,
): Float32Array {
  const peaks = new Float32Array(n)
  let max = 0
  for (let i = 0; i < n; i++) {
    const a = Math.floor(((timeOf(i / n) - offsetMs) / 1000) * sampleRate)
    const b = Math.ceil(((timeOf((i + 1) / n) - offsetMs) / 1000) * sampleRate)
    let m = 0
    for (let s = Math.max(0, a); s < Math.min(data.length, b); s++) {
      const v = Math.abs(data[s] ?? 0)
      if (v > m) {
        m = v
      }
    }
    peaks[i] = m
    if (m > max) {
      max = m
    }
  }
  if (max > 0) {
    for (let i = 0; i < n; i++) {
      peaks[i] = Math.sqrt((peaks[i] ?? 0) / max)
    }
  }
  return peaks
}
