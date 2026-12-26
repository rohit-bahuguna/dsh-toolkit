import test from 'node:test'
import assert from 'node:assert/strict'
import { subscribeWorkspaceEvents } from '../src/client/events.js'

function createClock() {
  let now = 0
  let nextId = 0
  const tasks = new Map()
  return {
    setTimeout(callback, delay) {
      const id = ++nextId
      tasks.set(id, { at: now + delay, interval: null, callback })
      return id
    },
    clearTimeout(id) {
      tasks.delete(id)
    },
    setInterval(callback, delay) {
      const id = ++nextId
      tasks.set(id, { at: now + delay, interval: delay, callback })
      return id
    },
    clearInterval(id) {
      tasks.delete(id)
    },
    tick(ms) {
      const target = now + ms
      for (;;) {
        let selected = null
        let selectedAt = Infinity
        for (const [id, task] of tasks) {
          if (task.at <= target && task.at < selectedAt) {
            selected = id
            selectedAt = task.at
          }
        }
        if (selected === null) break
        const task = tasks.get(selected)
        now = task.at
        if (task.interval === null) tasks.delete(selected)
        else task.at = now + task.interval
        task.callback()
      }
      now = target
    },
    pending() {
      return tasks.size
    }
  }
}

class FakeEventSource {
  static instances = []
  constructor(url) {
    this.url = url
    this.listeners = new Map()
    this.onerror = null
    this.onopen = null
    this.closed = false
    FakeEventSource.instances.push(this)
  }
  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type).add(listener)
  }
  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener)
  }
  close() {
    this.closed = true
  }
  open() {
    if (!this.closed) this.onopen?.()
  }
  error() {
    if (!this.closed) this.onerror?.()
  }
  change(data) {
    if (this.closed) return
    for (const listener of this.listeners.get('change') ?? []) listener({ data: JSON.stringify(data) })
  }
}

class FakeDocument {
  constructor() {
    this.visibilityState = 'visible'
    this.listeners = new Map()
  }
  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type).add(listener)
  }
  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener)
  }
  setVisibility(state) {
    this.visibilityState = state
    for (const listener of this.listeners.get('visibilitychange') ?? []) listener()
  }
}

function setup({ withEventSource = true } = {}) {
  const clock = createClock()
  const events = []
  const document = new FakeDocument()
  const window = {
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
    setInterval: clock.setInterval,
    clearInterval: clock.clearInterval
  }
  FakeEventSource.instances = []
  const dispose = subscribeWorkspaceEvents({
    sessionId: 's1',
    onEvent: (event) => events.push(event),
    EventSourceImpl: withEventSource ? FakeEventSource : undefined,
    windowRef: window,
    documentRef: document,
    pollMs: 5000,
    reconnectInitialMs: 10000,
    reconnectMaxMs: 40000
  })
  return { clock, events, document, dispose }
}

test('workspace events forward SSE changes and reconnect after a failure while polling', () => {
  const { clock, events, dispose } = setup()
  assert.equal(FakeEventSource.instances.length, 1)
  assert.match(FakeEventSource.instances[0].url, /\/dsh-code\/events\?sessionId=s1$/)
  FakeEventSource.instances[0].change({ type: 'git' })
  assert.deepEqual(events, [{ type: 'git', fallback: false }])
  FakeEventSource.instances[0].error()
  assert.equal(FakeEventSource.instances[0].closed, true)
  assert.deepEqual(events.at(-1), { type: 'poll', fallback: true })
  clock.tick(5000)
  assert.equal(events.filter((event) => event.type === 'poll').length, 2)
  clock.tick(5000)
  assert.equal(FakeEventSource.instances.length, 2)
  FakeEventSource.instances[1].open()
  assert.equal(events.at(-1).type, 'resume')
  const pollCount = events.filter((event) => event.type === 'poll').length
  clock.tick(20000)
  assert.equal(events.filter((event) => event.type === 'poll').length, pollCount)
  FakeEventSource.instances[1].change({ type: 'fs' })
  assert.deepEqual(events.at(-1), { type: 'fs', fallback: false })
  dispose()
  assert.equal(FakeEventSource.instances[1].closed, true)
  assert.equal(clock.pending(), 0)
})

test('workspace events retry SSE with backoff between polling refreshes', () => {
  const { clock, events, dispose } = setup()
  FakeEventSource.instances[0].error()
  assert.equal(FakeEventSource.instances.length, 1)
  clock.tick(9999)
  assert.equal(FakeEventSource.instances.length, 1)
  clock.tick(1)
  assert.equal(FakeEventSource.instances.length, 2)
  FakeEventSource.instances[1].error()
  clock.tick(19999)
  assert.equal(FakeEventSource.instances.length, 2)
  clock.tick(1)
  assert.equal(FakeEventSource.instances.length, 3)
  assert.ok(events.some((event) => event.type === 'poll' && event.fallback === true))
  dispose()
  assert.equal(clock.pending(), 0)
})

test('workspace events use polling when EventSource is unavailable', () => {
  const { clock, events, dispose } = setup({ withEventSource: false })
  assert.deepEqual(events, [{ type: 'poll', fallback: true }])
  clock.tick(5000)
  assert.equal(events.length, 2)
  clock.tick(5000)
  assert.equal(events.length, 3)
  dispose()
  assert.equal(clock.pending(), 0)
})

test('workspace events pause while hidden and resume on visibility', () => {
  const { clock, events, document, dispose } = setup()
  FakeEventSource.instances[0].error()
  const pollCount = events.filter((event) => event.type === 'poll').length
  document.setVisibility('hidden')
  clock.tick(30000)
  assert.equal(events.filter((event) => event.type === 'poll').length, pollCount)
  assert.equal(clock.pending(), 0)
  document.setVisibility('visible')
  assert.equal(events.at(-1).type, 'resume')
  assert.equal(FakeEventSource.instances.length, 2)
  FakeEventSource.instances[1].error()
  assert.ok(events.filter((event) => event.type === 'poll').length > pollCount)
  clock.tick(5000)
  assert.ok(events.filter((event) => event.type === 'poll').length > pollCount + 1)
  dispose()
  assert.equal(FakeEventSource.instances[1].closed, true)
  assert.equal(clock.pending(), 0)
})
