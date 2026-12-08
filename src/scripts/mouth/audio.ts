// 对应 vocalace app/web/src/lib/mouth/clip-audio.ts
import { mouthAudioCue } from '../../mouth/audio-cue'

export { mouthAudioCue }

type WindowWithWebkit = Window & {
  webkitAudioContext?: typeof AudioContext
}

let ctx: AudioContext | null = null
let gain: GainNode | null = null
let source: AudioBufferSourceNode | null = null

function AudioContextClass() {
  const Ctor = window.AudioContext ?? (window as WindowWithWebkit).webkitAudioContext
  if (!Ctor) {
    throw new Error('AudioContext unsupported')
  }
  return Ctor
}

function context() {
  if (!ctx) {
    ctx = new (AudioContextClass())()
    gain = ctx.createGain()
    gain.connect(ctx.destination)
  }
  return ctx
}

/** Call synchronously inside the tap. HTMLAudio on iOS takes over Now Playing. */
export function armMouthAudio() {
  try {
    const audio = context()
    if (audio.state === 'suspended') {
      void audio.resume()
    }
  }
  catch {
    // unsupported
  }
}

export function stopMouthAudio() {
  const node = source
  source = null
  if (!node) {
    return
  }
  node.onended = null
  try {
    node.stop()
  }
  catch {
    // already stopped
  }
  node.disconnect()
}

export function setMouthGain(muted: boolean) {
  if (gain) {
    gain.gain.value = muted ? 0 : 1
  }
}

export function setMouthRate(rate: number) {
  if (source) {
    source.playbackRate.value = rate
  }
}

export async function playMouthBuffer({
  buffer,
  rate,
  muted,
  cue,
}: {
  buffer: AudioBuffer
  rate: number
  muted: boolean
  cue: (now: number) => { when: number, offset: number }
}) {
  stopMouthAudio()
  const audio = context()
  if (!gain) {
    throw new Error('AudioContext gain missing')
  }
  setMouthGain(muted)
  await audio.resume()
  const { when, offset } = cue(audio.currentTime)
  if (offset >= buffer.duration) {
    return null
  }
  const node = audio.createBufferSource()
  node.buffer = buffer
  node.playbackRate.value = rate
  node.connect(gain)
  node.start(Math.max(when, audio.currentTime), Math.min(offset, buffer.duration - 0.001))
  source = node
  node.addEventListener('ended', () => {
    if (source === node) {
      source = null
    }
  })
  return node
}
