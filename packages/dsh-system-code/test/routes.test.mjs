import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply, inject } from '../src/host/index.js'
import { API_METHODS, API_PREFIX } from '../src/shared/protocol.js'

async function makeWorkspace(t) {
  const directory = await mkdtemp(join(tmpdir(), 'dsh-code-routes-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const workspace = join(directory, 'workspace')
  await mkdir(workspace)
  return workspace
}

function makeContext({ workspace, sessions, logs = [] }) {
  const routes = []
  const session = { header: { cwd: workspace } }
  const sessionsService = sessions ?? { get: (id) => (id === 's1' ? session : undefined) }
  const ctx = {
    connection: {
      fetch: {
        register(route) {
          routes.push(route)
          return async () => {}
        }
      }
    },
    sessions: sessionsService,
    get(name) {
      if (name === 'sessions') return sessionsService
      return undefined
    },
    effect(run) {
      run()
    },
    logger: { error: (...args) => logs.push(args) }
  }
  apply(ctx)
  return { routes, logs, route: (method) => routes.find((route) => route.path === API_PREFIX + '/' + method) }
}

function call(route, body) {
  return route.fetch(
    new Request('http://dsh.test' + route.path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body)
    })
  )
}

test('host plugin injects only the authenticated connection service', () => {
  assert.deepEqual(inject, ['connection'])
})

test('host plugin registers every API method on the owner-only /api channel', async (t) => {
  const workspace = await makeWorkspace(t)
  const { routes, route } = makeContext({ workspace })
  assert.equal(routes.length, Object.keys(API_METHODS).length)
  for (const method of Object.values(API_METHODS)) {
    const found = route(method)
    assert.ok(found, 'missing route for ' + method)
    assert.equal(found.path, API_PREFIX + '/' + method)
    assert.deepEqual(found.methods, ['POST'])
    assert.equal(found.requestBody, 'streaming')
  }
  const response = await call(route(API_METHODS.workspaceInfo), { sessionId: 's1' })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    ok: true,
    value: { sessionId: 's1', name: 'workspace', path: workspace, displayPath: workspace }
  })
})

test('workspace.info route returns English error envelopes for invalid requests', async (t) => {
  const workspace = await makeWorkspace(t)
  const { route } = makeContext({ workspace })
  const invalid = await call(route(API_METHODS.workspaceInfo), '{bad json')
  assert.equal(invalid.status, 400)
  assert.deepEqual(await invalid.json(), {
    ok: false,
    error: { code: 'validation-failed', message: 'The request body must be valid JSON.' }
  })
  const missing = await call(route(API_METHODS.workspaceInfo), { sessionId: 'absent' })
  assert.equal(missing.status, 404)
  assert.deepEqual(await missing.json(), {
    ok: false,
    error: {
      code: 'session-not-found',
      message: 'The chat session was not found. Open a chat session and try again.'
    }
  })
})

test('workspace.info route enforces its request body cap with 413', async (t) => {
  const workspace = await makeWorkspace(t)
  const { route } = makeContext({ workspace })
  const request = new Request('http://dsh.test/api/dsh-code/workspace.info', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId: 's1', padding: 'x'.repeat(5 * 1024 * 1024) })
  })
  const response = await route(API_METHODS.workspaceInfo).fetch(request)
  assert.equal(response.status, 413)
  const body = await response.json()
  assert.equal(body.ok, false)
  assert.equal(body.error.code, 'request-too-large')
})

test('workspace.info route maps unexpected errors without leaking details', async (t) => {
  const workspace = await makeWorkspace(t)
  const logs = []
  const { route } = makeContext({
    workspace,
    sessions: {
      get() {
        throw new Error('private session detail')
      }
    },
    logs
  })
  const response = await call(route(API_METHODS.workspaceInfo), { sessionId: 's1' })
  assert.equal(response.status, 500)
  const body = await response.json()
  assert.deepEqual(body, {
    ok: false,
    error: { code: 'internal-error', message: 'DSH Code could not complete the request on the host.' }
  })
  assert.ok(!JSON.stringify(body).includes('private session detail'))
  assert.equal(logs.length, 1)
})
