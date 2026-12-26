import test from 'node:test'
import assert from 'node:assert/strict'
import { chmod, lstat, mkdir, readFile, stat, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { API_METHODS } from '../src/shared/protocol.js'
import { makeWorkspace, createHost } from './helpers.mjs'

test('fs.list hides ignored directories and .git while showing hidden files', async (t) => {
  const { workspace } = await makeWorkspace(t)
  await mkdir(join(workspace, 'src'))
  for (const name of ['node_modules', 'dist', 'build', '.next', 'coverage', '.cache', '.git']) {
    await mkdir(join(workspace, name))
    await writeFile(join(workspace, name, 'hidden.txt'), 'hidden')
  }
  await writeFile(join(workspace, 'zeta.txt'), 'z')
  await writeFile(join(workspace, 'Alpha.txt'), 'a')
  await writeFile(join(workspace, '.hidden'), 'h')
  const host = createHost(workspace)
  const result = await host.call(API_METHODS.fsList, { sessionId: 's1', path: '' })
  assert.equal(result.status, 200)
  assert.equal(result.value.truncated, false)
  const names = result.value.entries.map((entry) => entry.name)
  for (const ignored of ['node_modules', 'dist', 'build', '.next', 'coverage', '.cache', '.git']) {
    assert.ok(!names.includes(ignored), ignored + ' must be hidden')
  }
  assert.ok(names.includes('.hidden'))
  assert.ok(names.includes('Alpha.txt'))
  assert.equal(result.value.entries[0].type, 'dir')
  assert.equal(result.value.entries[0].name, 'src')
  const files = result.value.entries.filter((entry) => entry.type !== 'dir').map((entry) => entry.name)
  assert.deepEqual(
    files,
    [...files].sort((left, right) => left.localeCompare(right, undefined, { sensitivity: 'base' }))
  )
})

test('fs.list truncates directories at 2,000 entries', async (t) => {
  const { workspace } = await makeWorkspace(t)
  const many = join(workspace, 'many')
  await mkdir(many)
  for (let index = 0; index < 2001; index += 1) {
    await writeFile(join(many, 'f' + String(index).padStart(4, '0') + '.txt'), '')
  }
  const host = createHost(workspace)
  const result = await host.call(API_METHODS.fsList, { sessionId: 's1', path: 'many' })
  assert.equal(result.status, 200)
  assert.equal(result.value.entries.length, 2000)
  assert.equal(result.value.truncated, true)
})

test('fs.read and fs.save preserve BOM, CRLF and file mode and enforce revisions', async (t) => {
  const { workspace } = await makeWorkspace(t)
  const file = join(workspace, 'notes.txt')
  await writeFile(file, Buffer.from('\uFEFFhello\r\nworld\r\n', 'utf8'))
  await chmod(file, 0o600)
  const host = createHost(workspace)
  const read = await host.call(API_METHODS.fsRead, { sessionId: 's1', path: 'notes.txt' })
  assert.equal(read.status, 200)
  assert.equal(read.value.content, 'hello\nworld\n')
  assert.equal(read.value.eol, 'crlf')
  assert.equal(read.value.bom, true)
  assert.equal(read.value.readOnly, false)
  assert.equal(read.value.binary, false)
  assert.equal(typeof read.value.revision, 'string')
  const save = await host.call(API_METHODS.fsSave, {
    sessionId: 's1',
    path: 'notes.txt',
    content: 'hello\nedited\n',
    revision: read.value.revision
  })
  assert.equal(save.status, 200)
  assert.notEqual(save.value.revision, read.value.revision)
  const bytes = await readFile(file)
  assert.deepEqual(bytes, Buffer.from('\uFEFFhello\r\nedited\r\n', 'utf8'))
  assert.equal((await stat(file)).mode & 0o777, 0o600)
  const conflict = await host.call(API_METHODS.fsSave, {
    sessionId: 's1',
    path: 'notes.txt',
    content: 'stale',
    revision: read.value.revision
  })
  assert.equal(conflict.status, 409)
  assert.equal(conflict.error.code, 'revision-conflict')
  assert.equal(await readFile(file, 'utf8'), '\uFEFFhello\r\nedited\r\n')
})

test('fs.read returns read-only states for binary, invalid UTF-8, large and symlink files', async (t) => {
  const { workspace } = await makeWorkspace(t)
  await writeFile(join(workspace, 'binary.bin'), Buffer.from([0, 1, 2, 3]))
  await writeFile(join(workspace, 'invalid.txt'), Buffer.from([0xc3, 0x28]))
  await writeFile(join(workspace, 'large.txt'), 'a'.repeat(2 * 1024 * 1024 + 100))
  await writeFile(join(workspace, 'target.txt'), 'target')
  await symlink('target.txt', join(workspace, 'link.txt'))
  const host = createHost(workspace)
  const binary = await host.call(API_METHODS.fsRead, { sessionId: 's1', path: 'binary.bin' })
  assert.equal(binary.value.binary, true)
  assert.equal(binary.value.readOnly, true)
  assert.equal(binary.value.reason, 'binary')
  assert.equal('content' in binary.value, false)
  const invalid = await host.call(API_METHODS.fsRead, { sessionId: 's1', path: 'invalid.txt' })
  assert.equal(invalid.value.binary, true)
  assert.equal(invalid.value.reason, 'unsupported-encoding')
  const large = await host.call(API_METHODS.fsRead, { sessionId: 's1', path: 'large.txt' })
  assert.equal(large.value.tooLarge, true)
  assert.equal(large.value.truncated, true)
  assert.equal(large.value.readOnly, true)
  assert.equal(large.value.reason, 'too-large')
  assert.ok(large.value.content.length <= 512 * 1024)
  const link = await host.call(API_METHODS.fsRead, { sessionId: 's1', path: 'link.txt' })
  assert.equal(link.value.readOnly, true)
  assert.equal(link.value.reason, 'symbolic-link')
  assert.equal(link.value.content, 'target')
  const saveBinary = await host.call(API_METHODS.fsSave, {
    sessionId: 's1',
    path: 'binary.bin',
    content: 'text',
    revision: binary.value.revision
  })
  assert.equal(saveBinary.status, 422)
  assert.equal(saveBinary.error.code, 'binary-file')
  const saveLarge = await host.call(API_METHODS.fsSave, {
    sessionId: 's1',
    path: 'large.txt',
    content: 'text',
    revision: large.value.revision
  })
  assert.equal(saveLarge.status, 413)
  const saveLink = await host.call(API_METHODS.fsSave, {
    sessionId: 's1',
    path: 'link.txt',
    content: 'text',
    revision: link.value.revision
  })
  assert.equal(saveLink.status, 400)
  assert.equal(saveLink.error.code, 'path-invalid')
})

test('fs.list marks symlinks, blocks escapes and permits browsing inside links', async (t) => {
  const { workspace, directory } = await makeWorkspace(t)
  await mkdir(join(workspace, 'real'))
  await writeFile(join(workspace, 'real', 'inside.txt'), 'inside')
  await writeFile(join(directory, 'outside.txt'), 'outside')
  await symlink('real', join(workspace, 'inside-link'))
  await symlink(join(directory, 'outside.txt'), join(workspace, 'escape-link'))
  const host = createHost(workspace)
  const root = await host.call(API_METHODS.fsList, { sessionId: 's1', path: '' })
  const insideLink = root.value.entries.find((entry) => entry.name === 'inside-link')
  const escapeLink = root.value.entries.find((entry) => entry.name === 'escape-link')
  assert.equal(insideLink.type, 'symlink')
  assert.equal(insideLink.escaped, false)
  assert.equal(insideLink.targetType, 'dir')
  assert.equal(escapeLink.type, 'symlink')
  assert.equal(escapeLink.escaped, true)
  const browsed = await host.call(API_METHODS.fsList, { sessionId: 's1', path: 'inside-link' })
  assert.equal(browsed.status, 200)
  assert.ok(browsed.value.entries.some((entry) => entry.path === 'inside-link/inside.txt'))
  const escaped = await host.call(API_METHODS.fsRead, { sessionId: 's1', path: 'escape-link' })
  assert.equal(escaped.status, 403)
  assert.equal(escaped.error.code, 'path-outside-workspace')
})

test('fs.create, fs.mkdir, fs.rename and fs.delete validate paths and protect the root', async (t) => {
  const { workspace } = await makeWorkspace(t)
  await writeFile(join(workspace, 'existing.txt'), 'existing')
  const host = createHost(workspace)
  const created = await host.call(API_METHODS.fsCreate, { sessionId: 's1', path: 'new/deep/file.txt' })
  assert.equal(created.status, 200)
  assert.equal(await readFile(join(workspace, 'new', 'deep', 'file.txt'), 'utf8'), '')
  const duplicate = await host.call(API_METHODS.fsCreate, { sessionId: 's1', path: 'existing.txt' })
  assert.equal(duplicate.status, 409)
  const folder = await host.call(API_METHODS.fsMkdir, { sessionId: 's1', path: 'folder' })
  assert.equal(folder.status, 200)
  assert.equal((await lstat(join(workspace, 'folder'))).isDirectory(), true)
  const moved = await host.call(API_METHODS.fsRename, {
    sessionId: 's1',
    from: 'new/deep/file.txt',
    to: 'folder/moved.txt'
  })
  assert.equal(moved.status, 200)
  assert.equal(await readFile(join(workspace, 'folder', 'moved.txt'), 'utf8'), '')
  const existingTarget = await host.call(API_METHODS.fsRename, {
    sessionId: 's1',
    from: 'existing.txt',
    to: 'folder/moved.txt'
  })
  assert.equal(existingTarget.status, 409)
  const rootRename = await host.call(API_METHODS.fsRename, { sessionId: 's1', from: 'existing.txt', to: '' })
  assert.equal(rootRename.status, 400)
  const rootDelete = await host.call(API_METHODS.fsDelete, { sessionId: 's1', path: '' })
  assert.equal(rootDelete.status, 400)
  const gitCreate = await host.call(API_METHODS.fsCreate, { sessionId: 's1', path: '.git/config' })
  assert.equal(gitCreate.status, 400)
  const deleted = await host.call(API_METHODS.fsDelete, { sessionId: 's1', path: 'folder' })
  assert.equal(deleted.status, 200)
  await assert.rejects(() => lstat(join(workspace, 'folder')))
  const traversal = await host.call(API_METHODS.fsRead, { sessionId: 's1', path: '../outside' })
  assert.equal(traversal.status, 403)
  const directoryRead = await host.call(API_METHODS.fsRead, { sessionId: 's1', path: 'new' })
  assert.equal(directoryRead.status, 400)
  assert.equal(directoryRead.error.code, 'is-directory')
  const fileList = await host.call(API_METHODS.fsList, { sessionId: 's1', path: 'existing.txt' })
  assert.equal(fileList.status, 400)
  assert.equal(fileList.error.code, 'not-directory')
})

test('fs.find lists matching files, ignores generated directories and obeys its limit', async (t) => {
  const { workspace } = await makeWorkspace(t)
  await mkdir(join(workspace, 'src'))
  await mkdir(join(workspace, 'node_modules'))
  await mkdir(join(workspace, '.git'))
  await writeFile(join(workspace, 'src', 'app.js'), '')
  await writeFile(join(workspace, 'src', 'readme.md'), '')
  await writeFile(join(workspace, 'node_modules', 'app-package.js'), '')
  await writeFile(join(workspace, '.git', 'app-config'), '')
  await writeFile(join(workspace, 'other.txt'), '')
  const host = createHost(workspace)
  const app = await host.call(API_METHODS.fsFind, { sessionId: 's1', query: 'app' })
  assert.equal(app.status, 200)
  assert.deepEqual(app.value.files, [{ path: 'src/app.js' }])
  const hidden = await host.call(API_METHODS.fsFind, { sessionId: 's1', query: 'config' })
  assert.deepEqual(hidden.value.files, [])
  const limited = await host.call(API_METHODS.fsFind, { sessionId: 's1', query: '', limit: 2 })
  assert.equal(limited.value.files.length, 2)
  assert.equal(limited.value.truncated, true)
})
