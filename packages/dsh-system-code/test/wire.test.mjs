import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ApiError,
  apiEndpoint,
  explainError,
  failureEnvelope,
  readJsonBody,
  successEnvelope
} from '../src/host/wire.js'

function jsonRequest(value, headers = {}) {
  return new Request('http://dsh.test/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(value)
  })
}

test('readJsonBody accepts one JSON object', async () => {
  assert.deepEqual(await readJsonBody(jsonRequest({ sessionId: 'abc' })), { sessionId: 'abc' })
})

test('readJsonBody requires an application/json content type', async () => {
  const request = new Request('http://dsh.test/api', { method: 'POST', body: '{}' })
  await assert.rejects(
    () => readJsonBody(request),
    (error) => error.code === 'validation-failed' && error.status === 400
  )
})

test('readJsonBody rejects malformed JSON, arrays and scalars', async () => {
  for (const body of ['not json', '[]', 'null', '42', '"text"']) {
    const request = new Request('http://dsh.test/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body
    })
    await assert.rejects(
      () => readJsonBody(request),
      (error) => error.code === 'validation-failed'
    )
  }
})

test('readJsonBody enforces the byte cap from the body length', async () => {
  const request = jsonRequest({ text: '0123456789'.repeat(20) })
  await assert.rejects(
    () => readJsonBody(request, 32),
    (error) => error.code === 'request-too-large' && error.status === 413
  )
})

test('readJsonBody enforces a declared content-length above the cap', async () => {
  const request = jsonRequest({ small: true }, { 'content-length': '9999' })
  await assert.rejects(
    () => readJsonBody(request, 32),
    (error) => error.code === 'request-too-large' && error.status === 413
  )
})

test('ApiError envelopes keep code and English message only', () => {
  const error = new ApiError(404, 'session-not-found', 'The chat session was not found.')
  assert.deepEqual(failureEnvelope(error), {
    ok: false,
    error: { code: 'session-not-found', message: 'The chat session was not found.' }
  })
  assert.deepEqual(successEnvelope({ value: 1 }), { ok: true, value: { value: 1 } })
})

test('explainError maps filesystem codes without exposing raw messages', () => {
  const cases = [
    ['ENOENT', 404, 'not-found'],
    ['EACCES', 403, 'permission-denied'],
    ['EPERM', 403, 'permission-denied'],
    ['EISDIR', 400, 'is-directory'],
    ['ENOTDIR', 400, 'not-directory'],
    ['EEXIST', 409, 'already-exists']
  ]
  for (const [code, status, expected] of cases) {
    const error = Object.assign(new Error('sensitive host detail'), { code })
    const explained = explainError(error)
    assert.equal(explained.status, status)
    assert.equal(explained.code, expected)
    assert.ok(!explained.message.includes('sensitive host detail'))
  }
  const unknown = explainError(new Error('secret stack detail'))
  assert.equal(unknown.status, 500)
  assert.equal(unknown.code, 'internal-error')
  assert.ok(!unknown.message.includes('secret stack detail'))
})

test('apiEndpoint returns the success envelope for handler values', async () => {
  const endpoint = apiEndpoint({ logger: { error() {} } }, async () => ({ sessionId: 's1', name: 'workspace' }))
  const response = await endpoint(jsonRequest({ sessionId: 's1' }))
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true, value: { sessionId: 's1', name: 'workspace' } })
})

test('apiEndpoint maps thrown failures and logs server-side without leaking details', async () => {
  const logged = []
  const endpoint = apiEndpoint({ logger: { error: (...args) => logged.push(args) } }, async () => {
    throw new Error('private stack detail')
  })
  const response = await endpoint(jsonRequest({}))
  assert.equal(response.status, 500)
  const body = await response.json()
  assert.deepEqual(body, {
    ok: false,
    error: { code: 'internal-error', message: 'DSH Code could not complete the request on the host.' }
  })
  assert.equal(logged.length, 1)
  assert.ok(!JSON.stringify(body).includes('private stack detail'))
})
