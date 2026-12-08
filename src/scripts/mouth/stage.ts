// 对应 vocalace app/web/src/components/mouth/mouth-stage.tsx
import type { Clip } from 'vocal-tract-viz/en-us'
import { VocalTract } from 'vocal-tract-viz'
import { hasSound, slugOf, soundClip, wordClip } from 'vocal-tract-viz/en-us'
import type { SpeechSpan } from 'vocal-tract-viz/en-us'
import type { MouthBlock, MouthLesson, MouthWord } from '../../mouth/schema'
import { soundPaths, wordPaths } from '../../mouth/schema'
import {
  FALLBACK_SPEECH,
  speechFromBuffer,
  speechFromVisemes,
  speechOfSlug,
  type VisemeEvent,
} from '../../mouth/speech-span'
import { alignSvgToVisemes, mountAzureSvg } from './front'
import { decodeMp3 } from './decode'
import { ClipPlayer } from './player'
import { ClipWaveform } from './waveform'

const lessonFiles = import.meta.glob<{ default: MouthLesson }>('../../data/mouth/**/*.json')

const DEFAULT_FRONT = '/phonetics/front-default.svg'
let defaultFront: Promise<string | null> | null = null
let timing: Promise<Record<string, SpeechSpan>> | null = null
let live: Stage | null = null

function loadDefaultFront() {
  defaultFront ??= fetch(DEFAULT_FRONT)
    .then(res => (res.ok ? res.text() : null))
    .catch(() => null)
  return defaultFront
}

function loadTiming() {
  timing ??= fetch('/phonetics/timing.json')
    .then(res => (res.ok ? res.json() as Promise<Record<string, SpeechSpan>> : {}))
    .catch(() => ({}))
  return timing
}

function lessonFromPath(path: string) {
  return path.replace(/^\/+|\/+$/g, '')
}

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function sec(ms: number) {
  return (ms / 1000).toFixed(2)
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent: HTMLElement) {
  const node = document.createElement(tag)
  node.className = className
  parent.append(node)
  return node
}

interface MouthMeta {
  visemes: VisemeEvent[]
  audioDurationMs: number
}

type Pick =
  | { kind: 'sound', id: string, note: string, focus: number }
  | { kind: 'word', id: string, note: string, focus: number, word: MouthWord }

export async function mount(host: HTMLElement) {
  const slug = lessonFromPath(location.pathname)
  const loader = lessonFiles[`../../data/mouth/${slug}.json`]
  if (!loader) {
    return
  }
  const data = (await loader()).default
  const id = host.dataset.vt
  const block = data.blocks.find(item => item.id === id)
  if (!block) {
    return
  }
  const stage = new Stage(host, block)
  stage.init()
}

class Stage {
  private readonly player = new ClipPlayer()
  private readonly card: HTMLElement
  private readonly sideHost: HTMLElement
  private readonly frontHost: HTMLElement
  private readonly phonesEl: HTMLElement
  private readonly playBtn: HTMLButtonElement
  private readonly wave: ClipWaveform
  private readonly timeEl: HTMLElement
  private readonly slowBtn: HTMLButtonElement
  private readonly muteBtn: HTMLButtonElement
  private readonly soundsEl: HTMLElement
  private readonly wordsEl: HTMLElement
  private readonly noteEl: HTMLElement
  private vt: VocalTract | null = null
  private frontSvg: SVGSVGElement | null = null
  private pick: Pick | null = null
  private loadGen = 0

  constructor(
    private readonly host: HTMLElement,
    private readonly block: MouthBlock,
  ) {
    this.card = el('div', 'vt-card', host)
    const board = el('div', 'vt-board', this.card)
    this.sideHost = el('div', 'vt-side', board)
    this.frontHost = el('div', 'vt-front', board)
    this.phonesEl = el('div', 'vt-phones', this.card)
    this.phonesEl.setAttribute('aria-live', 'polite')
    const controls = el('div', 'vt-controls', this.card)
    this.playBtn = el('button', 'vt-play', controls)
    this.playBtn.type = 'button'
    const canvas = el('canvas', 'vt-wave', controls)
    canvas.setAttribute('role', 'slider')
    canvas.setAttribute('aria-label', '播放进度')
    canvas.setAttribute('aria-valuemin', '0')
    canvas.setAttribute('aria-valuemax', '100')
    this.wave = new ClipWaveform(canvas)
    const meta = el('div', 'vt-meta', this.card)
    this.timeEl = el('span', 'vt-time', meta)
    this.slowBtn = el('button', 'vt-slow', meta)
    this.slowBtn.type = 'button'
    this.slowBtn.textContent = '0.5×'
    this.slowBtn.setAttribute('aria-label', '0.5× 慢放')
    this.muteBtn = el('button', 'vt-mute', meta)
    this.muteBtn.type = 'button'
    this.soundsEl = el('div', 'vt-picks', this.card)
    this.wordsEl = el('div', 'vt-picks', this.card)
    this.noteEl = el('p', 'vt-note', this.card)
  }

  init() {
    this.vt = new VocalTract(this.sideHost)
    this.sideHost.querySelector('svg')?.setAttribute('role', 'img')
    this.player.onFrame = () => this.paint()
    this.player.onState = () => this.syncControls()
    this.playBtn.addEventListener('click', () => void this.toggle())
    this.slowBtn.addEventListener('click', () => {
      this.player.setRate(this.player.rate === 1 ? 0.5 : 1)
    })
    this.muteBtn.addEventListener('click', () => {
      this.player.setMuted(!this.player.muted)
    })
    this.renderPicks()
    void loadDefaultFront().then((xml) => {
      if (xml && !this.frontSvg) {
        try {
          mountAzureSvg(this.frontHost, xml)
        }
        catch {
          // keep empty
        }
      }
    })
    const first = this.block.words[0] ?? null
    if (first) {
      void this.showWord(first)
    }
    else if (this.block.sounds[0]) {
      void this.showSound(this.block.sounds[0].sym)
    }
    this.host.classList.add('vt--ready')
    document.addEventListener('visibilitychange', this.onHide)
  }

  destroy() {
    if (live === this) {
      live = null
    }
    this.player.destroy()
    this.vt?.destroy()
    this.vt = null
    document.removeEventListener('visibilitychange', this.onHide)
  }

  private readonly onHide = () => {
    if (document.hidden) {
      this.player.pause()
    }
  }

  private async toggle() {
    if (this.player.playing) {
      this.player.pause()
      return
    }
    if (live && live !== this) {
      live.player.pause()
    }
    live = this
    if (reducedMotion()) {
      this.freeze()
    }
    await this.player.play()
  }

  private freeze() {
    const clip = this.player.clip
    const focus = this.pick?.focus ?? 0
    const seg = clip?.segments[focus] ?? clip?.segments[0]
    if (seg) {
      this.player.t = (seg.a + seg.b) / 2
      this.paint()
    }
  }

  private async showSound(sym: string) {
    const entry = this.block.sounds.find(item => item.sym === sym)
    if (!entry || !hasSound(sym)) {
      return
    }
    const gen = ++this.loadGen
    this.pick = { kind: 'sound', id: sym, note: entry.note, focus: 0 }
    this.markPicks()
    this.noteEl.textContent = entry.note
    const slug = slugOf(sym)
    const paths = soundPaths(slug)
    const [speechMap, buffer, front] = await Promise.all([
      loadTiming(),
      decodeMp3(paths.mp3),
      this.loadFront(paths.svg, paths.json),
    ])
    if (gen !== this.loadGen) {
      return
    }
    const clip = soundClip(sym, { src: slug, speech: speechOfSlug(slug, speechMap) })
    this.apply(clip, paths.mp3, buffer, front, 0)
  }

  private async showWord(word: MouthWord) {
    const gen = ++this.loadGen
    this.pick = { kind: 'word', id: word.word, note: word.note, focus: word.focus, word }
    this.markPicks()
    this.noteEl.textContent = word.note
    const paths = wordPaths(word.word)
    const [buffer, front] = await Promise.all([
      decodeMp3(paths.mp3),
      this.loadFront(paths.svg, paths.json),
    ])
    if (gen !== this.loadGen) {
      return
    }
    let speech: SpeechSpan = FALLBACK_SPEECH
    if (buffer) {
      speech = speechFromBuffer(buffer) ?? speech
    }
    if (speech === FALLBACK_SPEECH && front?.meta) {
      speech = speechFromVisemes(front.meta.visemes ?? [], front.meta.audioDurationMs)
    }
    const phones = word.phones.map(([sym, w]) => ({ sym, w }))
    const clip = phones.length ? wordClip(word.word, phones, speech) : null
    this.apply(clip, paths.mp3, buffer, front, word.focus)
  }

  private apply(
    clip: Clip | null,
    mp3: string,
    buffer: AudioBuffer | null,
    front: { svg: string, meta: MouthMeta } | null,
    focus: number,
  ) {
    this.player.pause()
    if (front) {
      try {
        this.frontSvg = mountAzureSvg(this.frontHost, alignSvgToVisemes(front.svg, front.meta.visemes ?? []))
      }
      catch {
        this.frontSvg = null
        this.frontHost.replaceChildren()
        const err = el('p', 'vt-front-error', this.frontHost)
        err.textContent = '口型资源缺失'
      }
    }
    this.player.setClip(clip, mp3, buffer)
    const seg = clip?.segments[focus] ?? clip?.segments[0]
    if (seg) {
      this.player.t = (seg.a + seg.b) / 2
    }
    this.paint()
    this.syncControls()
  }

  private async loadFront(svgSrc: string, jsonSrc: string) {
    try {
      const [svgRes, jsonRes] = await Promise.all([fetch(svgSrc), fetch(jsonSrc)])
      if (!svgRes.ok || !jsonRes.ok) {
        throw new Error('missing')
      }
      const svg = await svgRes.text()
      const meta = JSON.parse(await jsonRes.text()) as MouthMeta
      return { svg, meta }
    }
    catch {
      this.frontHost.replaceChildren()
      const err = el('p', 'vt-front-error', this.frontHost)
      err.textContent = '口型资源缺失'
      return null
    }
  }

  private paint() {
    const vt = this.vt
    const params = this.player.params
    if (vt) {
      if (params) {
        vt.set(params, this.player.clock)
      }
      else {
        vt.reset()
      }
    }
    if (this.frontSvg) {
      try {
        this.frontSvg.setCurrentTime(this.player.audioTime)
      }
      catch {
        // SMIL unsupported
      }
    }
    const current = this.currentSym()
    const svg = this.sideHost.querySelector('svg')
    if (svg && current) {
      svg.setAttribute('aria-label', `侧面：正在发 /${current}/`)
    }
    this.frontSvg?.setAttribute('aria-label', current ? `正面：正在发 /${current}/` : '正面口型')
    this.renderPhones(current)
    this.wave.paint(this.player.ratio)
    this.timeEl.textContent = `${sec(this.player.t)} / ${sec(this.player.end)} s`
  }

  private currentSym() {
    const clip = this.player.clip
    if (!clip) {
      return null
    }
    const t = this.player.t
    return clip.segments.find(seg => t >= seg.a && t < seg.b)?.sym ?? null
  }

  private renderPhones(current: string | null) {
    const clip = this.player.clip
    this.phonesEl.replaceChildren()
    if (!clip) {
      return
    }
    const focusSym = this.pick?.kind === 'word'
      ? this.pick.word.phones[this.pick.focus]?.[0]
      : this.pick?.id
    for (const seg of clip.segments) {
      const span = document.createElement('span')
      span.className = 'vt-phone'
      span.textContent = seg.sym
      if (seg.sym === current) {
        span.classList.add('vt-phone--on')
      }
      if (seg.sym === focusSym) {
        span.classList.add('vt-phone--focus')
      }
      this.phonesEl.append(span)
    }
  }

  private renderPicks() {
    this.soundsEl.replaceChildren()
    for (const sound of this.block.sounds) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'vt-pick'
      btn.textContent = `/${sound.sym}/`
      btn.addEventListener('click', () => void this.showSound(sound.sym))
      this.soundsEl.append(btn)
    }
    this.wordsEl.replaceChildren()
    for (const word of this.block.words) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'vt-pick'
      btn.textContent = word.word
      btn.addEventListener('click', () => void this.showWord(word))
      this.wordsEl.append(btn)
    }
  }

  private markPicks() {
    const id = this.pick?.id
    const kind = this.pick?.kind
    this.soundsEl.querySelectorAll<HTMLButtonElement>('.vt-pick').forEach((btn) => {
      btn.classList.toggle('vt-pick--on', kind === 'sound' && btn.textContent === `/${id}/`)
      btn.setAttribute('aria-pressed', String(kind === 'sound' && btn.textContent === `/${id}/`))
    })
    this.wordsEl.querySelectorAll<HTMLButtonElement>('.vt-pick').forEach((btn) => {
      btn.classList.toggle('vt-pick--on', kind === 'word' && btn.textContent === id)
      btn.setAttribute('aria-pressed', String(kind === 'word' && btn.textContent === id))
    })
  }

  private syncControls() {
    const p = this.player
    this.playBtn.disabled = p.loading || (!p.clip && !p.mp3Src)
    this.playBtn.setAttribute('aria-label', p.loading ? '加载音频' : p.playing ? '暂停' : '播放')
    this.playBtn.innerHTML = p.loading
      ? spinner()
      : p.playing
        ? pauseIcon()
        : playIcon()
    this.slowBtn.setAttribute('aria-pressed', String(p.rate !== 1))
    this.slowBtn.classList.toggle('is-on', p.rate !== 1)
    this.muteBtn.setAttribute('aria-pressed', String(!p.muted))
    this.muteBtn.setAttribute('aria-label', p.muted ? '声音（已关）' : '声音')
    this.muteBtn.textContent = p.muted ? '静音' : '声音'
    this.muteBtn.classList.toggle('is-on', !p.muted)
    this.wave.setTrack({
      buffer: p.buffer,
      ratio: p.ratio,
      endMs: p.end,
      offsetMs: p.clip?.snd ?? 0,
      disabled: p.loading || (!p.clip && !p.mp3Src),
      onSeek: (ratio) => {
        p.seekRatio(ratio)
        this.paint()
      },
    })
    this.timeEl.textContent = `${sec(p.t)} / ${sec(p.end)} s`
  }
}

function playIcon() {
  return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>'
}

function pauseIcon() {
  return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>'
}

function spinner() {
  return '<svg class="vt-spin" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="40 20"/></svg>'
}
