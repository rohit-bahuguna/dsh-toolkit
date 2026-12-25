import test from 'node:test'
import assert from 'node:assert/strict'
import { parentDirectory } from '../src/paths.js'

const cases = [
  ['/home/developer/Project/file.txt', '/home/developer/Project'],
  ['/home/developer/Project', '/home/developer'],
  ['/file', '/'],
  ['/', '/'],
  ['/a/b/', '/a'],
  ['folder/file.txt', 'folder'],
  ['file.txt', '.'],
  ['C:\\Users\\a\\file.txt', 'C:\\Users\\a'],
  ['C:\\file.txt', 'C:\\'],
  ['C:\\', 'C:\\']
]

for (const [input, expected] of cases) {
  test('parentDirectory(' + JSON.stringify(input) + ')', () => {
    assert.equal(parentDirectory(input), expected)
  })
}
