import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WorkspacePaths, normalizeWorkspacePath, pathIsInside } from '../src/host/paths.js'

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'dsh-code-paths-'))
  const workspace = join(root, 'workspace')
  const outside = join(root, 'outside')
  await mkdir(join(workspace, 'sub'), { recursive: true })
  await mkdir(outside, { recursive: true })
  await writeFile(join(workspace, 'a.txt'), 'hello')
  await writeFile(join(workspace, 'sub', 'nested.txt'), 'nested')
  await writeFile(join(outside, 'secret.txt'), 'secret')
  await symlink(join(workspace, 'sub'), join(workspace, 'inside-link'))
  await symlink(outside, join(workspace, 'escape-link'))
  await symlink(join(workspace, 'missing-target'), join(workspace, 'broken-link'))
  const guard = await WorkspacePaths.create(workspace)
  return { root, workspace, outside, guard }
}

test('normalizeWorkspacePath rejects traversal, absolute, NUL and backslash paths', () => {
  assert.equal(normalizeWorkspacePath('sub/nested.txt'), 'sub/nested.txt')
  assert.equal(normalizeWorkspacePath('file with spaces.txt'), 'file with spaces.txt')
  assert.equal(normalizeWorkspacePath('café/文件.txt'.replace('文件', 'notes')), 'café/notes.txt')
  assert.equal(normalizeWorkspacePath(''), '')
  assert.equal(normalizeWorkspacePath('.'), '')
  for (const bad of ['../outside', 'sub/../a.txt', '/etc/passwd', 'a//b', 'a/./b', 'a\\b', 'a\0b']) {
    assert.throws(
      () => normalizeWorkspacePath(bad),
      (error) => error.code === 'path-outside-workspace' || error.code === 'path-invalid'
    )
  }
  assert.throws(
    () => normalizeWorkspacePath('', { allowRoot: false }),
    (error) => error.code === 'path-invalid'
  )
})

test('pathIsInside recognizes root and descendants but not siblings', () => {
  assert.equal(pathIsInside('/a/root', '/a/root'), true)
  assert.equal(pathIsInside('/a/root', '/a/root/file'), true)
  assert.equal(pathIsInside('/a/root', '/a/root2/file'), false)
  assert.equal(pathIsInside('/a/root', '/a'), false)
})

test('WorkspacePaths resolves existing files and directories inside the workspace', async (t) => {
  const { guard } = await fixture()
  t.after(() => rm(join(guard.root, '..'), { recursive: true, force: true }))
  const root = await guard.existing('')
  assert.equal(root.relative, '')
  assert.equal(root.path, guard.root)
  const file = await guard.existing('a.txt')
  assert.equal(file.relative, 'a.txt')
  assert.equal(file.info.isFile(), true)
  const nested = await guard.existing('sub/nested.txt')
  assert.equal(nested.realPath.endsWith('sub/nested.txt'), true)
})

test('WorkspacePaths allows symlinks that resolve inside the workspace', async (t) => {
  const { guard } = await fixture()
  t.after(() => rm(join(guard.root, '..'), { recursive: true, force: true }))
  const link = await guard.existing('inside-link')
  assert.equal(link.isSymlink, true)
  assert.equal(pathIsInside(guard.root, link.realPath), true)
  const target = await guard.existing('inside-link/nested.txt')
  assert.equal(target.realPath.endsWith('sub/nested.txt'), true)
})

test('WorkspacePaths rejects symlink escapes and broken symlinks', async (t) => {
  const { guard } = await fixture()
  t.after(() => rm(join(guard.root, '..'), { recursive: true, force: true }))
  await assert.rejects(
    () => guard.existing('escape-link'),
    (error) => error.code === 'path-outside-workspace'
  )
  await assert.rejects(
    () => guard.existing('escape-link/secret.txt'),
    (error) => error.code === 'path-outside-workspace'
  )
  await assert.rejects(
    () => guard.existing('broken-link'),
    (error) => error.code === 'not-found'
  )
})

test('WorkspacePaths writable rejects root, symlink destinations and symlink parents', async (t) => {
  const { guard } = await fixture()
  t.after(() => rm(join(guard.root, '..'), { recursive: true, force: true }))
  await assert.rejects(
    () => guard.writable(''),
    (error) => error.code === 'path-invalid'
  )
  await assert.rejects(
    () => guard.writable('.'),
    (error) => error.code === 'path-invalid'
  )
  await assert.rejects(
    () => guard.writable('inside-link'),
    (error) => error.code === 'path-invalid'
  )
  await assert.rejects(
    () => guard.writable('inside-link/nested.txt'),
    (error) => error.code === 'path-invalid'
  )
  await assert.rejects(
    () => guard.writable('escape-link/secret.txt'),
    (error) => error.code === 'path-invalid'
  )
  const file = await guard.writable('a.txt')
  assert.equal(file.relative, 'a.txt')
})

test('WorkspacePaths createTarget verifies the nearest existing parent', async (t) => {
  const { guard } = await fixture()
  t.after(() => rm(join(guard.root, '..'), { recursive: true, force: true }))
  const fresh = await guard.createTarget('new.txt')
  assert.equal(fresh.path, join(guard.root, 'new.txt'))
  const nested = await guard.createTarget('sub/new/new.txt')
  assert.equal(nested.existingParent, join(guard.root, 'sub'))
  await assert.rejects(
    () => guard.createTarget('a.txt'),
    (error) => error.code === 'already-exists'
  )
  await assert.rejects(
    () => guard.createTarget('sub'),
    (error) => error.code === 'already-exists'
  )
  await assert.rejects(
    () => guard.createTarget('inside-link/new.txt'),
    (error) => error.code === 'path-invalid'
  )
  await assert.rejects(
    () => guard.createTarget('escape-link/new.txt'),
    (error) => error.code === 'path-invalid'
  )
  await assert.rejects(
    () => guard.createTarget(''),
    (error) => error.code === 'path-invalid'
  )
  await assert.rejects(
    () => guard.createTarget('a.txt/child.txt'),
    (error) => error.code === 'not-directory'
  )
})

test('WorkspacePaths supports Unicode and spaces in names', async (t) => {
  const { guard } = await fixture()
  t.after(() => rm(join(guard.root, '..'), { recursive: true, force: true }))
  const created = await guard.createTarget('café notes/新.txt')
  assert.equal(created.relative, 'café notes/新.txt')
})
