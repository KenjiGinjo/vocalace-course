// 对应 vocalace app/web/src/components/phonetics/azure-mouth-player.ts mountAzureSvg
// + app/web/src/lib/phonetics-data.ts alignSvgToVisemes
import type { VisemeEvent } from '../../mouth/speech-span'

/** Match vocal-tract-viz side-view skin (src/markup.ts: tis, tis2). */
const SIDE_SKIN: Record<string, string> = {
  front_face: '#f3dfd0',
  front_chin: '#e6c4ae',
  front_north: '#e6c4ae',
}

export function firstAbsoluteBeginSec(svgXml: string) {
  let min = Infinity
  for (const match of svgXml.matchAll(/\bbegin="(\d+(?:\.\d+)?|\.\d+)s"/g)) {
    min = Math.min(min, Number(match[1]))
  }
  return Number.isFinite(min) ? min : 0
}

/**
 * Azure redlips often starts SMIL at 0.5s while first speech viseme is ~0.1s.
 * Shift absolute begin= so lip motion lines up with audio.
 */
export function alignSvgToVisemes(svgXml: string, visemes: VisemeEvent[]) {
  const speech = visemes.find(v => v.visemeId !== 0)
  const targetSec = speech ? speech.offsetMs / 1000 : 0
  const lead = firstAbsoluteBeginSec(svgXml)
  if (lead <= 0 || Math.abs(lead - targetSec) < 0.02) {
    return svgXml
  }
  return svgXml.replaceAll(`begin="${lead}s"`, `begin="${Number(targetSec.toFixed(4))}s"`)
}

export function mountAzureSvg(host: HTMLElement, svgXml: string) {
  host.replaceChildren()
  const doc = new DOMParser().parseFromString(svgXml, 'image/svg+xml')
  if (doc.querySelector('parsererror')) {
    throw new Error('SVG 解析失败')
  }
  const root = doc.documentElement
  if (root.localName.toLowerCase() !== 'svg') {
    throw new Error('不是 SVG')
  }
  for (const script of root.querySelectorAll('script')) {
    script.remove()
  }
  const svg = document.importNode(root, true) as unknown as SVGSVGElement
  svg.setAttribute('width', '100%')
  svg.setAttribute('height', '100%')
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  svg.setAttribute('role', 'img')
  svg.style.display = 'block'
  for (const [id, fill] of Object.entries(SIDE_SKIN)) {
    svg.querySelector(`#${id}`)?.setAttribute('fill', fill)
  }
  host.appendChild(svg)
  try {
    svg.pauseAnimations()
    svg.setCurrentTime(0)
  }
  catch {
    // SMIL unsupported
  }
  return svg
}
