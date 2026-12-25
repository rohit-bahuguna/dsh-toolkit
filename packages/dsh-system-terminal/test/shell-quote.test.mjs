import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { shellQuote } from '../src/shell-quote.js'

const values = [
  '/tmp/plain',
  '/tmp/with space/file',
  "/tmp/it's quoted",
  '/tmp/a"b$c`d',
  '/tmp/line\nbreak',
  '/tmp/*?[glob]',
  '/tmp/back\\slash'
]

for (const value of values) {
  test('shellQuote survives a bash round trip: ' + JSON.stringify(value), () => {
    let output
    try {
      output = execFileSync('bash', ['-c', 'printf %s ' + shellQuote(value)], { encoding: 'utf8' })
    } catch (error) {
      if (error.code === 'ENOENT') return
      throw error
    }
    assert.equal(output, value)
  })
}

test('shellQuote wraps a plain value in single quotes', () => {
  assert.equal(shellQuote('abc'), "'abc'")
})

test('shellQuote closes, escapes and reopens embedded single quotes', () => {
  assert.equal(shellQuote("it's"), "'it'\\''s'")
})
