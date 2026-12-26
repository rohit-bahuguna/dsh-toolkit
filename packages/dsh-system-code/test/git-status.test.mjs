import test from 'node:test'
import assert from 'node:assert/strict'
import { groupGitFiles, parseGitStatus } from '../src/shared/git-status.js'

const NUL = String.fromCharCode(0)
const HASH = 'a'.repeat(40)
const HASH2 = 'b'.repeat(40)

function status(tokens) {
  return tokens.join(NUL) + NUL
}

test('parseGitStatus parses porcelain v2 records, renames, untracked and conflicts', () => {
  const output = status([
    '# branch.oid ' + HASH,
    '# branch.head main',
    '# branch.upstream origin/main',
    '# branch.ab +2 -1',
    '1 .M N... 100644 100644 100644 ' + HASH + ' ' + HASH2 + ' file with spaces.txt',
    '1 M. N... 100644 100644 100644 ' + HASH + ' ' + HASH2 + ' staged.txt',
    '1 MM N... 100644 100644 100644 ' + HASH + ' ' + HASH2 + ' both.txt',
    '2 R. N... 100644 100644 100644 ' + HASH + ' ' + HASH2 + ' R100 new name.txt',
    'old name.txt',
    'u UU N... 100644 100644 100644 100644 ' + HASH + ' ' + HASH + ' ' + HASH + ' conflict file.txt',
    '? untracked name.txt',
    '? café notes.md'
  ])
  const parsed = parseGitStatus(output)
  assert.deepEqual(parsed.branch, {
    oid: HASH,
    name: 'main',
    detached: false,
    unborn: false,
    upstream: 'origin/main',
    ahead: 2,
    behind: 1
  })
  assert.deepEqual(
    parsed.files.map((file) => [
      file.path,
      file.origPath,
      file.indexStatus,
      file.worktreeStatus,
      file.untracked,
      file.conflict
    ]),
    [
      ['file with spaces.txt', null, null, 'M', false, false],
      ['staged.txt', null, 'M', null, false, false],
      ['both.txt', null, 'M', 'M', false, false],
      ['new name.txt', 'old name.txt', 'R', null, false, false],
      ['conflict file.txt', null, 'U', 'U', false, true],
      ['untracked name.txt', null, null, '?', true, false],
      ['café notes.md', null, null, '?', true, false]
    ]
  )
})

test('parseGitStatus keeps newlines and NUL-safe NUL-separated paths', () => {
  const weird = 'folder/line\nbreak.txt'
  const output = status([
    '# branch.oid ' + HASH,
    '# branch.head main',
    '1 M. N... 100644 100644 100644 ' + HASH + ' ' + HASH + ' ' + weird
  ])
  const parsed = parseGitStatus(output)
  assert.equal(parsed.files[0].path, weird)
})

test('parseGitStatus reports detached and unborn branches', () => {
  const detached = parseGitStatus(status(['# branch.oid ' + HASH, '# branch.head (detached)', '? one.txt']))
  assert.equal(detached.branch.detached, true)
  assert.equal(detached.branch.name, null)
  assert.equal(detached.files[0].path, 'one.txt')

  const unborn = parseGitStatus(
    status([
      '# branch.oid (initial)',
      '# branch.head main',
      '1 A. N... 000000 100644 100644 ' + HASH + ' ' + HASH + ' new.txt'
    ])
  )
  assert.equal(unborn.branch.unborn, true)
  assert.equal(unborn.branch.oid, null)
  assert.equal(unborn.branch.name, 'main')
  assert.equal(unborn.files[0].indexStatus, 'A')
})

test('groupGitFiles puts shared files in staged and unstaged and separates conflicts/untracked', () => {
  const parsed = parseGitStatus(
    status([
      '# branch.oid ' + HASH,
      '# branch.head main',
      '1 .M N... 100644 100644 100644 ' + HASH + ' ' + HASH + ' unstaged.txt',
      '1 M. N... 100644 100644 100644 ' + HASH + ' ' + HASH + ' staged.txt',
      '1 MM N... 100644 100644 100644 ' + HASH + ' ' + HASH + ' both.txt',
      'u UU N... 100644 100644 100644 100644 ' + HASH + ' ' + HASH + ' ' + HASH + ' conflict.txt',
      '? untracked.txt'
    ])
  )
  const groups = groupGitFiles(parsed.files)
  assert.deepEqual(
    groups.conflicts.map((file) => file.path),
    ['conflict.txt']
  )
  assert.deepEqual(
    groups.staged.map((file) => file.path),
    ['staged.txt', 'both.txt']
  )
  assert.deepEqual(
    groups.unstaged.map((file) => file.path),
    ['unstaged.txt', 'both.txt']
  )
  assert.deepEqual(
    groups.untracked.map((file) => file.path),
    ['untracked.txt']
  )
})
