// 对应 vocalace app/web/src/hooks/use-clip-player.ts
import type { Clip } from 'vocal-tract-viz/en-us'
import type { VocalTractParams } from 'vocal-tract-viz'
import {
  armMouthAudio,
  mouthAudioCue,
  playMouthBuffer,
  setMouthGain,
  setMouthRate,
  stopMouthAudio,
} from './audio'

export class ClipPlayer {
  clip: Clip | null = null
  mp3Src: string | null = null
  buffer: AudioBuffer | null = null
  playing = false
  loading = false
  t = 0
  clock = 0
  rate = 1
  muted = false
  onFrame: () => void = () => {}
  onState: () => void = () => {}

  private raf = 0
  private gen = 0
  private last = 0
  private ended = false

  get end() {
    return this.clip?.end ?? 1
  }

  get ratio() {
    return this.clip ? this.t / this.clip.end : 0
  }

  get audioTime() {
    return this.clip ? Math.max(0, (this.t - this.clip.snd) / 1000) : this.t / 1000
  }

  get params(): VocalTractParams | null {
    return this.clip ? this.clip.params(this.t) : null
  }

  setClip(clip: Clip | null, mp3Src: string | null, buffer: AudioBuffer | null) {
    this.stopLoop()
    this.gen += 1
    stopMouthAudio()
    this.playing = false
    this.loading = false
    this.ended = false
    this.clip = clip
    this.mp3Src = mp3Src
    this.buffer = buffer
    this.t = 0
    this.clock = 0
    this.onFrame()
    this.onState()
  }

  seekRatio(p: number) {
    const span = this.end
    this.pause()
    this.ended = false
    this.t = Math.min(Math.max(p, 0), 0.999) * span
    this.onFrame()
    this.onState()
  }

  seekMs(ms: number) {
    this.seekRatio(ms / this.end)
  }

  setRate(value: number) {
    this.rate = value
    if (this.playing && this.buffer && this.clip && this.t < this.clip.snd) {
      void this.startVoice(this.buffer, this.gen)
      this.onState()
      return
    }
    setMouthRate(value)
    this.onState()
  }

  setMuted(value: boolean) {
    this.muted = value
    setMouthGain(value)
    this.onState()
  }

  pause() {
    this.stopLoop()
    stopMouthAudio()
    this.playing = false
    this.onState()
  }

  destroy() {
    this.setClip(null, null, null)
  }

  async play() {
    armMouthAudio()
    const gen = ++this.gen
    if (this.ended || (this.clip && this.t >= this.clip.end - 1)) {
      this.t = 0
      this.ended = false
    }
    this.stopLoop()
    stopMouthAudio()
    const current = this.clip
    const src = this.mp3Src
    const buffer = this.buffer
    if (!src || !buffer) {
      this.begin(gen, current)
      return
    }
    this.loading = true
    this.onState()
    try {
      const node = await this.startVoice(buffer, gen)
      if (gen !== this.gen) {
        stopMouthAudio()
        return
      }
      this.begin(gen, current)
      if (!current) {
        if (!node) {
          this.playing = false
          this.onState()
          return
        }
        node.addEventListener('ended', () => {
          if (gen !== this.gen) {
            return
          }
          this.playing = false
          this.t = 0
          this.onFrame()
          this.onState()
        })
      }
    }
    catch {
      if (gen === this.gen) {
        this.playing = false
        this.loading = false
        this.onState()
      }
    }
  }

  private async startVoice(buffer: AudioBuffer, gen: number) {
    const node = await playMouthBuffer({
      buffer,
      rate: this.rate,
      muted: this.muted,
      cue: now => mouthAudioCue(this.t, this.clip?.snd ?? 0, this.rate, now),
    })
    if (gen !== this.gen) {
      stopMouthAudio()
      return null
    }
    return node
  }

  private begin(gen: number, current: Clip | null) {
    if (gen !== this.gen) {
      return
    }
    this.playing = true
    this.loading = false
    this.last = performance.now()
    this.stopLoop()
    this.onState()
    if (current) {
      this.raf = requestAnimationFrame(this.frame)
    }
  }

  private readonly frame = (now: number) => {
    if (!this.playing) {
      return
    }
    const dt = Math.max(0, Math.min(now - this.last, 100))
    this.last = now
    this.clock += dt
    const next = this.t + dt * this.rate
    const span = this.clip?.end ?? 1
    if (next >= span) {
      this.stopLoop()
      stopMouthAudio()
      this.playing = false
      this.t = span
      this.ended = true
      this.onFrame()
      this.onState()
      return
    }
    this.t = next
    this.onFrame()
    this.raf = requestAnimationFrame(this.frame)
  }

  private stopLoop() {
    if (this.raf) {
      cancelAnimationFrame(this.raf)
    }
    this.raf = 0
  }
}
