import { z } from 'zod'

export const MouthSoundSchema = z.object({
  sym: z.string().min(1),
  note: z.string().min(1),
})

export const MouthWordSchema = z.object({
  word: z.string().min(1),
  ipa: z.string().regex(/^\/[^/\n]+\/$/),
  phones: z.array(z.tuple([z.string().min(1), z.number().positive()])),
  focus: z.number().int().nonnegative(),
  note: z.string().min(1),
})

export const MouthBlockSchema = z.object({
  id: z.string().min(1),
  sounds: z.array(MouthSoundSchema).min(1),
  words: z.array(MouthWordSchema).min(2).max(6),
  pairs: z.array(z.tuple([z.string().min(1), z.string().min(1)])),
})

export const MouthLessonSchema = z.object({
  version: z.literal(1),
  lesson: z.string().min(1),
  reviewed: z.boolean(),
  source: z.object({
    hash: z.string().min(1),
    model: z.string().min(1),
    prompt: z.string().min(1),
  }),
  blocks: z.array(MouthBlockSchema).min(1),
})

export type MouthSound = z.infer<typeof MouthSoundSchema>
export type MouthWord = z.infer<typeof MouthWordSchema>
export type MouthBlock = z.infer<typeof MouthBlockSchema>
export type MouthLesson = z.infer<typeof MouthLessonSchema>

export function soundPaths(slug: string) {
  const base = `/phonetics/sounds/${slug}`
  return {
    mp3: `${base}/mouth.mp3`,
    svg: `${base}/mouth.svg`,
    json: `${base}/mouth.json`,
  }
}

export function wordPaths(word: string) {
  const base = `/phonetics/words/${word.trim().toLowerCase()}`
  return {
    mp3: `${base}/mouth.mp3`,
    svg: `${base}/mouth.svg`,
    json: `${base}/mouth.json`,
  }
}

export function noteLength(note: string) {
  return [...note.replace(/\s/g, '')].length
}
