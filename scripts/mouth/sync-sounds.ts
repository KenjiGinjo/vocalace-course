/**
 * Copy VocalAce chart-sound mouth assets into public/phonetics.
 * Does not copy App's public/phonetics/words (those are App word mp3s).
 */
import { cp, mkdir, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '../..')
const SRC = join(ROOT, '../vocalace/app/web/public/phonetics')
const DEST = join(ROOT, 'public/phonetics')

async function main() {
  const sounds = join(SRC, 'sounds')
  await stat(sounds)
  await mkdir(DEST, { recursive: true })
  await cp(sounds, join(DEST, 'sounds'), { recursive: true })
  await cp(join(SRC, 'timing.json'), join(DEST, 'timing.json'))
  await cp(join(SRC, 'front-default.svg'), join(DEST, 'front-default.svg'))
  const slugs = (await readdir(join(DEST, 'sounds'))).filter(name => !name.startsWith('.'))
  console.log(`copied ${slugs.length} sounds + timing.json + front-default.svg → public/phonetics/`)
}

await main()
