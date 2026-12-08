// 对应 vocalace app/web/src/components/mouth/clip-waveform.tsx
import { WAVE_BAR_GAP, WAVE_BAR_W, waveColumns, wavePeaks } from '../../mouth/wave-peaks'

const KNOB_R = 7

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export class ClipWaveform {
  private peaks: Float32Array | null = null
  private buffer: AudioBuffer | null = null
  private ratio = 0
  private endMs = 1
  private offsetMs = 0
  private disabled = false
  private onSeek: (p: number) => void = () => {}
  private drag = false

  constructor(private readonly el: HTMLCanvasElement) {
    this.el.addEventListener('pointerdown', this.onDown)
    this.el.addEventListener('pointermove', this.onMove)
    this.el.addEventListener('pointerup', this.onUp)
    this.el.addEventListener('pointercancel', this.onUp)
    this.el.addEventListener('keydown', this.onKey)
    new ResizeObserver(() => {
      this.computePeaks()
      this.paint(this.ratio)
    }).observe(this.el)
  }

  setTrack(opts: {
    buffer: AudioBuffer | null
    ratio: number
    endMs: number
    offsetMs: number
    disabled: boolean
    onSeek: (p: number) => void
  }) {
    this.buffer = opts.buffer
    this.endMs = opts.endMs
    this.offsetMs = opts.offsetMs
    this.disabled = opts.disabled
    this.onSeek = opts.onSeek
    this.el.tabIndex = opts.disabled ? -1 : 0
    this.el.classList.toggle('is-disabled', opts.disabled || !opts.buffer)
    this.computePeaks()
    this.paint(opts.ratio)
  }

  paint(p: number) {
    this.ratio = p
    const el = this.el
    const g = el.getContext('2d')
    if (!g) {
      return
    }
    const w = el.clientWidth
    const h = el.clientHeight
    if (!w || !h) {
      return
    }
    const dpr = window.devicePixelRatio || 1
    const pw = Math.round(w * dpr)
    const ph = Math.round(h * dpr)
    if (el.width !== pw || el.height !== ph) {
      el.width = pw
      el.height = ph
      this.computePeaks()
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, w, h)
    const css = getComputedStyle(el)
    const accent = css.color || '#0f766e'
    const line = css.getPropertyValue('--wave-line').trim() || '#cbd5e1'
    const surface = css.getPropertyValue('--wave-surface').trim() || '#ffffff'
    const mid = h / 2
    const n = this.peaks?.length ?? waveColumns(w)
    for (let i = 0; i < n; i++) {
      const x = i * (WAVE_BAR_W + WAVE_BAR_GAP)
      const amp = Math.max(WAVE_BAR_W, (this.peaks?.[i] ?? 0) * (h - 6))
      g.fillStyle = (x + WAVE_BAR_W / 2) / w <= p ? accent : line
      g.beginPath()
      g.roundRect(x, mid - amp / 2, WAVE_BAR_W, amp, WAVE_BAR_W / 2)
      g.fill()
    }
    if (!this.disabled) {
      const x = clamp(Math.round(p * w), KNOB_R + 1, w - KNOB_R - 1)
      g.fillStyle = accent
      g.fillRect(x - 1, 0, 2, h)
      g.beginPath()
      g.arc(x, mid, KNOB_R, 0, Math.PI * 2)
      g.fillStyle = surface
      g.fill()
      g.lineWidth = 3
      g.strokeStyle = accent
      g.stroke()
    }
    el.setAttribute('aria-valuenow', String(Math.round(p * 100)))
  }

  private computePeaks() {
    const el = this.el
    const buf = this.buffer
    const span = this.endMs
    if (!buf || span <= 0) {
      this.peaks = null
      return
    }
    const n = waveColumns(el.clientWidth)
    if (n < 1) {
      this.peaks = null
      return
    }
    this.peaks = wavePeaks(
      buf.getChannelData(0),
      buf.sampleRate,
      n,
      p => p * span,
      this.offsetMs,
    )
  }

  private readonly onDown = (event: PointerEvent) => {
    if (this.disabled) {
      return
    }
    this.drag = true
    this.el.setPointerCapture(event.pointerId)
    this.seek(event)
  }

  private readonly onMove = (event: PointerEvent) => {
    if (this.drag) {
      this.seek(event)
    }
  }

  private readonly onUp = () => {
    this.drag = false
  }

  private readonly onKey = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 0.02 : event.key === 'ArrowLeft' ? -0.02 : 0
    if (!step || this.disabled) {
      return
    }
    event.preventDefault()
    this.onSeek(clamp(this.ratio + step, 0, 1))
  }

  private seek(event: PointerEvent) {
    const rect = this.el.getBoundingClientRect()
    this.onSeek((event.clientX - rect.left) / rect.width)
  }
}
