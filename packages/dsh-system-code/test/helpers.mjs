import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../src/host/index.js'
import { API_PREFIX } from '../src/shared/protocol.js'

export async function makeWorkspace(t, prefix = 'dsh-code-test-') {
  const directory = await mkdtemp(join(tmpdir(), prefix))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const workspace = join(directory, 'workspace')
  await mkdir(workspace)
  return { directory, workspace }
}

export function createHost(workspace, options = {}) {
  const routes = new Map()
  const logs = []
  const sessionId = options.sessionId ?? 's1'
  const live = options.live ?? { header: { cwd: workspace } }
  const sessions = options.sessions ?? {
    get: (id) => (id === sessionId ? live : undefined)
  }
  const ctx = {
    connection: {
      fetch: {
        register(route) {
          routes.set(route.path, route)
          return async () => {}
        }
      }
    },
    sessions,
    get(name) {
      if (name === 'sessions') return sessions
      if (options.services !== undefined && name in options.services) return options.services[name]
      return undefined
    },
    effect(run) {
      run()
    },
    logger: { error: (...args) => logs.push(args) }
  }
  apply(ctx)
  async function call(method, body, { signal } = {}) {
    const route = routes.get(API_PREFIX + '/' + method)
    if (route === undefined) throw new Error('No route for ' + method)
    const response = await route.fetch(
      new Request('http://dsh.test' + route.path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal
      })
    )
    const payload = await response.json()
    return { status: response.status, payload, ok: payload.ok === true, value: payload.value, error: payload.error }
  }
  return { ctx, routes, logs, call }
}
