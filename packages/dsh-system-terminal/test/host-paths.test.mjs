import test from 'node:test'
import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { entryName, PathInputError, relativeUploadSegments, resolveHostPath } from '../src/host-paths.js'

test('resolveHostPath accepts absolute paths and ~ shortcuts', () => {
  assert.equal(resolveHostPath('/tmp/example'), '/tmp/example')
  assert.equal(resolveHostPath('~'), homedir())
  assert.equal(resolveHostPath('~/work'), join(homedir(), 'work'))
  assert.equal(resolveHostPath(undefined, '/fallback'), '/fallback')
})

test('resolveHostPath rejects relative, empty and NUL paths', () => {
  assert.throws(() => resolveHostPath('relative/path'), PathInputError)
  assert.throws(() => resolveHostPath(''), PathInputError)
  assert.throws(() => resolveHostPath('/tmp/a\0b'), PathInputError)
  assert.throws(() => resolveHostPath(42), PathInputError)
  assert.throws(() => resolveHostPath(undefined), PathInputError)
})

test('entryName accepts ordinary Unicode and spaced names', () => {
  assert.equal(entryName('hello world.txt'), 'hello world.txt')
  assert.equal(entryName('résumé.md'), 'résumé.md')
})

test('entryName rejects separators, traversal and control characters', () => {
  for (const invalid of ['', '.', '..', 'a/b', 'a\\b', 'bad\nname', 'bad\0name', 12]) {
    assert.throws(() => entryName(invalid), PathInputError, JSON.stringify(invalid))
  }
  assert.throws(() => entryName('x'.repeat(256)), PathInputError)
})

test('relativeUploadSegments keeps safe nested segments', () => {
  assert.deepEqual(relativeUploadSegments('file.txt'), ['file.txt'])
  assert.deepEqual(relativeUploadSegments('nested/deeper/file.txt'), ['nested', 'deeper', 'file.txt'])
})

test('relativeUploadSegments rejects traversal, empty segments and backslashes', () => {
  for (const invalid of ['', '/file.txt', 'folder//file.txt', '../escape', 'a/../b', 'a\\b', 'clean/']) {
    assert.throws(() => relativeUploadSegments(invalid), PathInputError, JSON.stringify(invalid))
  }
})
