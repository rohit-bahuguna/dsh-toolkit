import test from 'node:test'
import assert from 'node:assert/strict'
import { chmod, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { API_METHODS } from '../src/shared/protocol.js'
import { makeWorkspace, createHost } from './helpers.mjs'

async function searchFixture(t) {
  const { workspace } = await makeWorkspace(t)
  await mkdir(join(workspace, 'src'))
  await mkdir(join(workspace, 'node_modules'))
  await writeFile(join(workspace, 'src', 'a.txt'), 'Hello world\nhello there\nHELLO\n')
  await writeFile(join(workspace, 'src', 'b.md'), 'foo bar\nfood\n')
  await writeFile(join(workspace, 'node_modules', 'skip.txt'), 'Hello\n')
  await writeFile(join(workspace, 'binary.bin'), Buffer.from([0, 72, 101, 108, 108, 111]))
  await writeFile(join(workspace, 'src', 'large.txt'), 'Hello' + 'x'.repeat(1024 * 1024 + 10))
  return { workspace }
}

test('search.query respects case, whole-word, regex and include/exclude options', async (t) => {
  const { workspace } = await searchFixture(t)
  const host = createHost(workspace)
  const insensitive = await host.call(API_METHODS.searchQuery, { sessionId: 's1', query: 'hello' })
  assert.equal(insensitive.status, 200)
  assert.equal(insensitive.value.matches.length, 3)
  assert.deepEqual(
    insensitive.value.matches.map((match) => [match.path, match.line, match.column]),
    [
      ['src/a.txt', 1, 1],
      ['src/a.txt', 2, 1],
      ['src/a.txt', 3, 1]
    ]
  )
  assert.deepEqual(
    insensitive.value.files.map((file) => file.path),
    ['src/a.txt']
  )
  const sensitive = await host.call(API_METHODS.searchQuery, {
    sessionId: 's1',
    query: 'hello',
    caseSensitive: true
  })
  assert.equal(sensitive.value.matches.length, 1)
  assert.equal(sensitive.value.matches[0].line, 2)
  const whole = await host.call(API_METHODS.searchQuery, {
    sessionId: 's1',
    query: 'foo',
    wholeWord: true
  })
  assert.equal(whole.value.matches.length, 1)
  assert.equal(whole.value.matches[0].line, 1)
  const regex = await host.call(API_METHODS.searchQuery, {
    sessionId: 's1',
    query: 'foo\\s+bar',
    regex: true
  })
  assert.equal(regex.status, 200)
  assert.equal(regex.value.matches.length, 1)
  const include = await host.call(API_METHODS.searchQuery, {
    sessionId: 's1',
    query: 'foo',
    wholeWord: true,
    include: '*.md'
  })
  assert.deepEqual(
    include.value.matches.map((match) => match.path),
    ['src/b.md']
  )
  const exclude = await host.call(API_METHODS.searchQuery, {
    sessionId: 's1',
    query: 'hello',
    exclude: 'src/**'
  })
  assert.equal(exclude.value.matches.length, 0)
  const invalid = await host.call(API_METHODS.searchQuery, {
    sessionId: 's1',
    query: '(',
    regex: true
  })
  assert.equal(invalid.status, 422)
  assert.equal(invalid.error.code, 'validation-failed')
})

test('search.query skips ignored directories, binaries and files over 1 MiB', async (t) => {
  const { workspace } = await searchFixture(t)
  const host = createHost(workspace)
  const result = await host.call(API_METHODS.searchQuery, { sessionId: 's1', query: 'Hello' })
  assert.deepEqual(
    result.value.files.map((file) => file.path),
    ['src/a.txt']
  )
})

test('search.query caps matches and marks the result truncated', async (t) => {
  const { workspace } = await makeWorkspace(t)
  const lines = []
  for (let index = 0; index < 1001; index += 1) lines.push('needle ' + index)
  await writeFile(join(workspace, 'lots.txt'), lines.join('\n') + '\n')
  const host = createHost(workspace)
  const result = await host.call(API_METHODS.searchQuery, { sessionId: 's1', query: 'needle' })
  assert.equal(result.value.matches.length, 1000)
  assert.equal(result.value.truncated, true)
})

test('search.replace replaces matches atomically with revision checks and preserves BOM/EOL/mode', async (t) => {
  const { workspace } = await makeWorkspace(t)
  const file = join(workspace, 'notes.txt')
  await writeFile(file, Buffer.from('\uFEFFHello\r\nHello\r\n', 'utf8'))
  await chmod(file, 0o600)
  await writeFile(join(workspace, 'other.txt'), 'Hello\n')
  const host = createHost(workspace)
  const query = await host.call(API_METHODS.searchQuery, {
    sessionId: 's1',
    query: 'Hello',
    caseSensitive: true
  })
  assert.equal(query.value.matches.length, 3)
  const revisions = Object.fromEntries(query.value.files.map((entry) => [entry.path, entry.revision]))
  const replaced = await host.call(API_METHODS.searchReplace, {
    sessionId: 's1',
    query: 'Hello',
    replacement: 'Bye',
    caseSensitive: true,
    revisions
  })
  assert.equal(replaced.status, 200)
  assert.equal(replaced.value.totalReplacements, 3)
  assert.deepEqual(await readFile(file), Buffer.from('\uFEFFBye\r\nBye\r\n', 'utf8'))
  assert.equal((await stat(file)).mode & 0o777, 0o600)
  assert.equal(await readFile(join(workspace, 'other.txt'), 'utf8'), 'Bye\n')
})

test('search.replace throws a conflict without partial writes when a revision is stale', async (t) => {
  const { workspace } = await makeWorkspace(t)
  const first = join(workspace, 'first.txt')
  const second = join(workspace, 'second.txt')
  await writeFile(first, 'needle\n')
  await writeFile(second, 'needle\n')
  const host = createHost(workspace)
  const query = await host.call(API_METHODS.searchQuery, { sessionId: 's1', query: 'needle' })
  const revisions = Object.fromEntries(query.value.files.map((entry) => [entry.path, entry.revision]))
  await writeFile(second, 'needle changed\n')
  const conflict = await host.call(API_METHODS.searchReplace, {
    sessionId: 's1',
    query: 'needle',
    replacement: 'replacement',
    revisions
  })
  assert.equal(conflict.status, 409)
  assert.equal(conflict.error.code, 'revision-conflict')
  assert.equal(await readFile(first, 'utf8'), 'needle\n')
  assert.equal(await readFile(second, 'utf8'), 'needle changed\n')
})

test('search.replace supports regex replacement and validates requests', async (t) => {
  const { workspace } = await makeWorkspace(t)
  await writeFile(join(workspace, 'numbers.txt'), 'item 12 and 345\n')
  const host = createHost(workspace)
  const query = await host.call(API_METHODS.searchQuery, {
    sessionId: 's1',
    query: '\\d+',
    regex: true
  })
  const revisions = Object.fromEntries(query.value.files.map((entry) => [entry.path, entry.revision]))
  const replaced = await host.call(API_METHODS.searchReplace, {
    sessionId: 's1',
    query: '\\d+',
    regex: true,
    replacement: 'N',
    revisions
  })
  assert.equal(replaced.status, 200)
  assert.equal(await readFile(join(workspace, 'numbers.txt'), 'utf8'), 'item N and N\n')
  const invalid = await host.call(API_METHODS.searchReplace, {
    sessionId: 's1',
    query: 'item',
    replacement: 'x',
    revisions: {}
  })
  assert.equal(invalid.status, 409)
})
