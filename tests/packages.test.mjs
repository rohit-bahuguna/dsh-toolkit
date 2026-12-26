import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const repository = 'git+https://github.com/rohit-bahuguna/dsh-toolkit'
const names = ['dsh-system-files', 'dsh-system-terminal', 'dsh-system-code']
const requiredArtifacts = [
  'package.json',
  'README.md',
  'LICENSE',
  'index.js',
  'client.js',
  'cordis.patch.yml',
  'icon.svg'
]
const forbiddenText = ['@local/']
const forbiddenPatterns = [/\/home\/(?!user\b)/, /\/Users\//, /127\.0\.0\.1:\d+/, /\.service\b/, /\bVPS\b/]

function walk(directory, files = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'test') continue
    const path = join(directory, entry.name)
    if (entry.isDirectory()) walk(path, files)
    else files.push(path)
  }
  return files
}

for (const name of names) {
  const dir = join(root, 'packages', name)
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))

  test(name + ': public manifest metadata', () => {
    assert.equal(pkg.name, name)
    assert.equal(pkg.private, undefined)
    assert.equal(pkg.license, 'MIT')
    assert.match(pkg.version, /^\d+\.\d+\.\d+/)
    assert.equal(pkg.repository?.url, repository + '.git')
    assert.equal(pkg.repository?.directory, 'packages/' + name)
    assert.match(pkg.engines?.dsh ?? '', /\d/)
    assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
    assert.equal(pkg.exports?.['.'], './index.js')
    assert.equal(pkg.exports?.['./client'], './client.js')
  })

  test(name + ': required artifacts exist and publish', () => {
    for (const file of requiredArtifacts) {
      assert.ok(existsSync(join(dir, file)), file + ' is missing')
      if (!['package.json', 'README.md', 'LICENSE'].includes(file))
        assert.ok(pkg.files.includes(file), file + ' is not in files')
    }
  })

  test(name + ': bundle patch inserts the public package name', () => {
    const patch = readFileSync(join(dir, 'cordis.patch.yml'), 'utf8')
    assert.match(patch, new RegExp('name:\\s*' + name + '\\b'))
  })

  test(name + ': built client registers under the public package id', () => {
    const client = readFileSync(join(dir, 'client.js'), 'utf8')
    assert.ok(client.startsWith('window.__ModuleLoader__.load({'))
    assert.ok(client.includes('id: "' + name + '"'))
    assert.ok(!client.includes('@local/'))
  })

  test(name + ': license is MIT and names the copyright holder', () => {
    const license = readFileSync(join(dir, 'LICENSE'), 'utf8')
    assert.match(license, /^MIT License/)
    assert.match(license, /Rohit Bahuguna/)
  })

  test(name + ': no local machine paths or old scope leak into published files', () => {
    for (const file of walk(dir)) {
      if (file.includes('.client.body.')) continue
      const content = readFileSync(file, 'utf8')
      for (const text of forbiddenText) assert.ok(!content.includes(text), file + ' contains ' + text)
      for (const pattern of forbiddenPatterns) assert.ok(!pattern.test(content), file + ' matches ' + pattern)
    }
  })
}

for (const file of [
  'LICENSE',
  'README.md',
  'SECURITY.md',
  'CONTRIBUTING.md',
  'CODE_OF_CONDUCT.md',
  'THIRD_PARTY_NOTICES.md',
  'CHANGELOG.md'
]) {
  test('root file exists: ' + file, () => {
    assert.ok(existsSync(join(root, file)))
  })
}

test('public agent and workflow docs contain no machine-specific markers', () => {
  const markers = [/\/home\//, /\/Users\//, /127\.0\.0\.1:\d+/, /\.service\b/, /\bVPS\b/]
  for (const file of ['AGENTS.md', 'docs/development-workflow.md']) {
    const text = readFileSync(join(root, file), 'utf8')
    for (const marker of markers) assert.ok(!marker.test(text), file + ' matches ' + marker)
  }
})

test('machine-local instruction overlays are ignored', () => {
  const ignore = readFileSync(join(root, '.gitignore'), 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
  for (const file of ['AGENTS.local.md', 'CLAUDE.local.md']) assert.ok(ignore.includes(file), file + ' is not ignored')
})
