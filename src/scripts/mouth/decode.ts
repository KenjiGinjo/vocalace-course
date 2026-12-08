// 对应 vocalace app/web/src/lib/mouth/decode-mp3.ts
const cache = new Map<string, Promise<AudioBuffer | null>>()

/** Decode an mp3 URL for waveform peaks / speech envelope. Cached by URL. */
export function decodeMp3(src: string): Promise<AudioBuffer | null> {
  let pending = cache.get(src)
  if (!pending) {
    pending = (async () => {
      try {
        const res = await fetch(src)
        if (!res.ok) {
          return null
        }
        const ctx = new OfflineAudioContext(1, 1, 44100)
        const bytes = await res.arrayBuffer()
        return await ctx.decodeAudioData(bytes.slice(0))
      }
      catch {
        return null
      }
    })()
    cache.set(src, pending)
  }
  return pending
}
