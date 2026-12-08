import { describe, expect, test } from 'bun:test'
import { waveColumns, wavePeaks } from './wave-peaks'

describe('wavePeaks', () => {
  test('column count follows bar pitch', () => {
    expect(waveColumns(5)).toBe(1)
    expect(waveColumns(10)).toBe(2)
  })

  test('maps timeline slices onto the loudest sample', () => {
    const data = new Float32Array(1000)
    data[250] = 0.25
    data[750] = 1
    const peaks = wavePeaks(data, 1000, 2, p => p * 1000, 0)
    expect(peaks[0]!).toBeCloseTo(Math.sqrt(0.25), 5)
    expect(peaks[1]!).toBeCloseTo(1, 5)
  })

  test('offset skips the clip lead-in', () => {
    const data = new Float32Array(1000)
    data[0] = 1
    data[400] = 0.25
    const peaks = wavePeaks(data, 1000, 1, p => 200 + p * 800, 200)
    expect(peaks[0]!).toBeCloseTo(1, 5)
  })
})
