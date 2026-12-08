/**
 * Copy vocal-tract-viz dist into src/vendor/vocal-tract-viz.
 * The library is not on npm; CI only sees this vendored copy.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { $ } from 'bun'

const ROOT = join(import.meta.dir, '../..')
const LIB = join(ROOT, '../vocal-tract-viz')
const DEST = join(ROOT, 'src/vendor/vocal-tract-viz')

async function main() {
  const pkg = JSON.parse(await readFile(join(LIB, 'package.json'), 'utf8')) as { version: string }
  console.log(`building vocal-tract-viz ${pkg.version} …`)
  await $`npm run build`.cwd(LIB)
  const commit = (await $`git rev-parse --short HEAD`.cwd(LIB).text()).trim()
  await mkdir(DEST, { recursive: true })
  await $`rsync -a --delete --exclude package.json --exclude COMMIT ${join(LIB, 'dist')}/ ${DEST}/`
  await writeFile(join(DEST, 'COMMIT'), `${commit}\n`)
  await writeFile(join(DEST, 'package.json'), `${JSON.stringify({
    name: 'vocal-tract-viz',
    version: pkg.version,
    type: 'module',
    license: 'MIT',
    sideEffects: false,
    exports: {
      '.': {
        types: './index.d.ts',
        import: './vocal-tract-viz.js',
      },
      './en-us': {
        types: './en-us/index.d.ts',
        import: './en-us.js',
      },
    },
  }, null, 2)}\n`)
  console.log(`vendored ${pkg.version} @ ${commit} → src/vendor/vocal-tract-viz/`)
}

await main()
