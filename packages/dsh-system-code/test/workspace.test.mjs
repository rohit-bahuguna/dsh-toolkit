import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { createWorkspaceInfoHandler, resolveSessionWorkspace, validateSessionId } from '../src/host/workspace.js'

async function tempDir(t, prefix = 'dsh-code-workspace-') {
  const directory = await mkdtemp(join(tmpdir(), prefix))
  t.after(() => rm(directory, { recursive: true, force: true }))
  return directory
}

function contextWith({ sessions, persistence, workingDirectory } = {}) {
  const services = { sessions, sessionPersistence: persistence, workingDirectory }
  return { get: (name) => services[name] }
}

test('validateSessionId rejects empty and control-character ids', () => {
  assert.equal(validateSessionId('session-1'), 'session-1')
  for (const bad of [undefined, null, '', '   ', 'a\0b', 'a\nb', 42]) {
    assert.throws(
      () => validateSessionId(bad),
      (error) => error.code === 'validation-failed'
    )
  }
})

test('resolveSessionWorkspace uses the live session header workspace', async (t) => {
  const workspace = join(await tempDir(t), 'my project')
  await mkdir(workspace)
  const ctx = contextWith({
    sessions: { get: (id) => (id === 's1' ? { header: { cwd: workspace } } : undefined) }
  })
  const resolved = await resolveSessionWorkspace(ctx, 's1')
  assert.equal(resolved.sessionId, 's1')
  assert.equal(resolved.root, workspace)
  assert.equal(resolved.path, workspace)
  assert.equal(resolved.name, 'my project')
})

test('resolveSessionWorkspace prefers the effective working directory for a live session', async (t) => {
  const base = await tempDir(t)
  const original = join(base, 'original')
  const changed = join(base, 'changed')
  await mkdir(original)
  await mkdir(changed)
  const session = { header: { cwd: original } }
  const ctx = contextWith({
    sessions: { get: () => session },
    workingDirectory: { get: (value) => (value === session ? changed : original) }
  })
  const resolved = await resolveSessionWorkspace(ctx, 's1')
  assert.equal(resolved.root, changed)
})

test('resolveSessionWorkspace falls back to the header when workingDirectory throws', async (t) => {
  const workspace = await tempDir(t)
  const session = { header: { cwd: workspace } }
  const ctx = contextWith({
    sessions: { get: () => session },
    workingDirectory: {
      get() {
        throw new Error('projection unavailable')
      }
    }
  })
  const resolved = await resolveSessionWorkspace(ctx, 's1')
  assert.equal(resolved.root, workspace)
})

test('resolveSessionWorkspace reads a stored session through sessionPersistence', async (t) => {
  const workspace = await tempDir(t)
  const ctx = contextWith({
    sessions: { get: () => undefined },
    persistence: {
      async stat(id) {
        return id === 'stored' ? { header: { cwd: workspace, id } } : undefined
      }
    }
  })
  const resolved = await resolveSessionWorkspace(ctx, 'stored')
  assert.equal(resolved.root, workspace)
})

test('resolveSessionWorkspace reports missing sessions and invalid ids', async () => {
  const ctx = contextWith({ sessions: { get: () => undefined } })
  await assert.rejects(
    () => resolveSessionWorkspace(ctx, 'missing'),
    (error) => {
      assert.equal(error.status, 404)
      assert.equal(error.code, 'session-not-found')
      return true
    }
  )
  await assert.rejects(
    () => resolveSessionWorkspace(ctx, ''),
    (error) => {
      assert.equal(error.status, 400)
      assert.equal(error.code, 'validation-failed')
      return true
    }
  )
})

test('resolveSessionWorkspace reports missing, unreadable and non-directory workspaces', async (t) => {
  const base = await tempDir(t)
  const file = join(base, 'not-a-folder')
  await writeFile(file, 'x')
  const missing = join(base, 'missing')
  for (const cwd of [undefined, '', file, missing]) {
    const ctx = contextWith({ sessions: { get: () => ({ header: { cwd } }) } })
    await assert.rejects(
      () => resolveSessionWorkspace(ctx, 's1'),
      (error) => {
        assert.equal(error.status, 422)
        assert.equal(error.code, 'workspace-unavailable')
        return true
      }
    )
  }
})

test('workspace.info handler returns only display metadata and reads the session id from the body', async (t) => {
  const workspace = join(await tempDir(t), 'workspace')
  await mkdir(workspace)
  const ctx = contextWith({ sessions: { get: () => ({ header: { cwd: workspace } }) } })
  const handler = createWorkspaceInfoHandler(ctx)
  const response = await handler(
    new Request('http://dsh.test/api/dsh-code/workspace.info', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId: 's1' })
    })
  )
  assert.deepEqual(response, {
    sessionId: 's1',
    name: basename(workspace),
    path: workspace,
    displayPath: workspace
  })
})

test('workspace.info handler requires a string sessionId', async () => {
  const ctx = contextWith({ sessions: { get: () => undefined } })
  const handler = createWorkspaceInfoHandler(ctx)
  await assert.rejects(
    () =>
      handler(
        new Request('http://dsh.test/api/dsh-code/workspace.info', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ sessionId: 42 })
        })
      ),
    (error) => error.code === 'validation-failed'
  )
})
