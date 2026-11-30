import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve('dist')
const IGNORED = new Set(['sw.js', 'LICENSE', '_headers'])

const walk = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await walk(full)))
    } else {
      files.push(full)
    }
  }
  return files
}

const files = await walk(root)
const precache = files
  .map((file) => path.relative(root, file).split(path.sep).join('/'))
  .filter((file) => !IGNORED.has(file) && !file.endsWith('.map'))
  .sort()
  .map((file) => `./${file}`)

const packageJson = JSON.parse(await readFile('package.json', 'utf8'))
const template = await readFile('src/sw.js', 'utf8')
const buildHash = createHash('sha256')
  .update(template)
  .update(precache.join('\n'))
  .digest('hex')
  .slice(0, 8)
const source = template
  .replace('__CACHE_VERSION__', `${packageJson.version}-${buildHash}`)
  .replace('__PRECACHE__', JSON.stringify(precache, null, 2))

await writeFile(path.join(root, 'sw.js'), source)
