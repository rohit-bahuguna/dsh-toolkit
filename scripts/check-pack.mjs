import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packages = readdirSync(join(root, 'packages'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()
const required = ['package.json', 'README.md', 'LICENSE', 'index.js', 'client.js', 'cordis.patch.yml', 'icon.svg']
let failed = false

for (const name of packages) {
  const dir = join(root, 'packages', name)
  const output = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: dir,
    encoding: 'utf8'
  })
  const [info] = JSON.parse(output)
  const files = info.files.map((file) => file.path)
  const missing = required.filter((file) => !files.includes(file))
  const forbidden = files.filter(
    (file) => file.startsWith('test/') || file.includes('node_modules/') || file.endsWith('.tgz')
  )
  if (missing.length > 0 || forbidden.length > 0) {
    console.error(name + ': missing [' + missing.join(', ') + '] forbidden [' + forbidden.join(', ') + ']')
    failed = true
  } else {
    console.log(
      name + ': ' + files.length + ' files, ' + info.size + ' packed bytes, ' + info.unpackedSize + ' unpacked bytes'
    )
  }
}

if (failed) process.exit(1)
