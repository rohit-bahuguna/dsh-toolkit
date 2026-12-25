import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../src/host.js'

function mountRoutes() {
  const routes = new Map()
  const ctx = {
    effect(run) {
      run()
    },
    connection: {
      fetch: {
        register(route) {
          routes.set(route.path, route)
        }
      }
    },
    logger: { error() {} }
  }
  apply(ctx)
  return async function call(path, init) {
    const route = routes.get(new URL(path, 'http://127.0.0.1').pathname)
    if (route === undefined) throw new Error('No route for ' + path)
    return route.fetch(new Request('http://127.0.0.1' + path, init))
  }
}

test('terminal host routes list, create and upload inside a folder', async () => {
  const call = mountRoutes()
  const root = mkdtempSync(join(tmpdir(), 'dsh-toolkit-terminal-routes-'))
  try {
    const created = await call('/api/system-terminal/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dir: root, name: 'new.txt', type: 'file' })
    })
    assert.equal(created.status, 200)
    const createdPayload = await created.json()
    assert.equal(createdPayload.name, 'new.txt')
    assert.equal(readFileSync(join(root, 'new.txt'), 'utf8'), '')

    const folder = await call('/api/system-terminal/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dir: root, name: 'folder', type: 'directory' })
    })
    assert.equal(folder.status, 200)
    assert.ok(existsSync(join(root, 'folder')))

    const duplicate = await call('/api/system-terminal/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dir: root, name: 'new.txt', type: 'file' })
    })
    assert.equal(duplicate.status, 409)
    assert.equal((await duplicate.json()).error.code, 'already-exists')

    const listed = await call('/api/system-terminal/list?path=' + encodeURIComponent(root))
    const listPayload = await listed.json()
    assert.equal(listed.status, 200)
    assert.deepEqual(
      listPayload.entries.map((entry) => entry.name + ':' + entry.type),
      ['folder:directory', 'new.txt:file']
    )

    const upload = await call('/api/system-terminal/upload?path=' + encodeURIComponent(root) + '&name=hello.txt', {
      method: 'POST',
      body: Buffer.from('hello upload')
    })
    assert.equal(upload.status, 200)
    assert.equal(readFileSync(join(root, 'hello.txt'), 'utf8'), 'hello upload')

    const second = await call('/api/system-terminal/upload?path=' + encodeURIComponent(root) + '&name=hello.txt', {
      method: 'POST',
      body: Buffer.from('second copy')
    })
    assert.equal(second.status, 200)
    const secondPayload = await second.json()
    assert.equal(secondPayload.name, 'hello (1).txt')
    assert.equal(readFileSync(join(root, 'hello (1).txt'), 'utf8'), 'second copy')

    const nested = await call(
      '/api/system-terminal/upload?path=' +
        encodeURIComponent(join(root, 'folder')) +
        '&relative=' +
        encodeURIComponent('sub/inner.txt'),
      { method: 'POST', body: Buffer.from('nested') }
    )
    assert.equal(nested.status, 200)
    assert.equal(readFileSync(join(root, 'folder', 'sub', 'inner.txt'), 'utf8'), 'nested')

    const traversal = await call(
      '/api/system-terminal/upload?path=' +
        encodeURIComponent(root) +
        '&relative=' +
        encodeURIComponent('../escape.txt'),
      { method: 'POST', body: Buffer.from('bad') }
    )
    assert.equal(traversal.status, 400)
    assert.ok(!existsSync(join(root, '..', 'escape.txt')))

    const badName = await call('/api/system-terminal/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dir: root, name: 'a/b', type: 'file' })
    })
    assert.equal(badName.status, 400)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
