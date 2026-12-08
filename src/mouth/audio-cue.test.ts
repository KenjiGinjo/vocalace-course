import { describe, expect, test } from 'bun:test'
import { mouthAudioCue } from './audio-cue'

describe('mouthAudioCue', () => {
  test('schedules the buffer after the clip lead-in', () => {
    expect(mouthAudioCue(0, 150, 1, 10)).toEqual({ when: 10.15, offset: 0 })
    expect(mouthAudioCue(0, 150, 0.5, 10)).toEqual({ when: 10.3, offset: 0 })
  })

  test('seeks into the buffer once past snd', () => {
    expect(mouthAudioCue(200, 150, 1, 10)).toEqual({ when: 10, offset: 0.05 })
  })
})
