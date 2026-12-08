// 对应 vocalace app/web/src/lib/mouth/speech-span.ts
import type { SpeechSpan } from 'vocal-tract-viz/en-us'

export interface VisemeEvent {
  offsetMs: number
  visemeId: number
}

export const FALLBACK_SPEECH: SpeechSpan = { on: 150, off: 450 }

/** Same envelope as vocal-tract-viz `scripts/audio_timing.py`: 10 ms windows, 6% of peak. */
export function speechFromBuffer(buffer: AudioBuffer): SpeechSpan | null {
  const channel = buffer.getChannelData(0)
  if (!channel.length) {
    return null
  }
  const windowSamples = Math.max(1, Math.round(buffer.sampleRate * 0.01))
  const env: number[] = []
  for (let i = 0; i < channel.length; i += windowSamples) {
    let peak = 0
    const end = Math.min(i + windowSamples, channel.length)
    for (let j = i; j < end; j++) {
      const a = Math.abs(channel[j]!)
      if (a > peak) {
        peak = a
      }
    }
    env.push(peak)
  }
  const thr = Math.max(...env) * 0.06
  if (!(thr > 0)) {
    return null
  }
  const first = env.findIndex(v => v > thr)
  if (first < 0) {
    return null
  }
  let last = first
  for (let i = env.length - 1; i >= first; i--) {
    if (env[i]! > thr) {
      last = i
      break
    }
  }
  return { on: first * 10, off: last * 10 + 10 }
}

/** Viseme times run ~100 ms early relative to the mp3. */
export function speechFromVisemes(visemes: VisemeEvent[], audioDurationMs?: number): SpeechSpan {
  const speech = visemes.find(v => v.visemeId !== 0)
  const last = [...visemes].reverse().find(v => v.visemeId !== 0)
  const on = speech ? Math.max(0, Math.round(speech.offsetMs + 100)) : FALLBACK_SPEECH.on
  const off = last
    ? Math.round(last.offsetMs + 100)
    : (typeof audioDurationMs === 'number' && audioDurationMs > on ? Math.round(audioDurationMs) : FALLBACK_SPEECH.off)
  return { on, off: Math.max(off, on + 120) }
}

export function speechOfSlug(slug: string, timing: Record<string, SpeechSpan>): SpeechSpan {
  return timing[slug] ?? FALLBACK_SPEECH
}
