import test from 'node:test'
import assert from 'node:assert/strict'
import { collectProblems, problemCodeText, problemSeverityName } from '../src/shared/problems.js'

test('problemSeverityName maps Monaco marker severities', () => {
  assert.equal(problemSeverityName(8), 'error')
  assert.equal(problemSeverityName(4), 'warning')
  assert.equal(problemSeverityName(2), 'info')
  assert.equal(problemSeverityName(1), 'hint')
  assert.equal(problemSeverityName(99), 'info')
  assert.equal(problemCodeText({ value: '2304' }), '2304')
  assert.equal(problemCodeText(2304), '2304')
  assert.equal(problemCodeText(null), '')
})

test('collectProblems sorts diagnostics by file, line and column and counts severities', () => {
  const result = collectProblems([
    {
      tabId: 'tab-b',
      title: 'b.ts',
      path: 'src/b.ts',
      markers: [
        {
          severity: 4,
          startLineNumber: 2,
          startColumn: 1,
          endLineNumber: 2,
          endColumn: 3,
          message: 'warn',
          source: 'ts',
          code: { value: '6133' }
        }
      ]
    },
    {
      tabId: 'tab-a',
      title: 'a.ts',
      path: 'src/a.ts',
      markers: [
        { severity: 8, startLineNumber: 3, startColumn: 4, endLineNumber: 3, endColumn: 5, message: 'bad type' },
        {
          severity: 8,
          startLineNumber: 1,
          startColumn: 9,
          endLineNumber: 1,
          endColumn: 10,
          message: 'syntax',
          source: 'ts',
          code: '1005'
        },
        { severity: 2, startLineNumber: 2, startColumn: 1, endLineNumber: 2, endColumn: 2, message: 'unnecessary' },
        { severity: 1, startLineNumber: 2, startColumn: 1, endLineNumber: 2, endColumn: 2, message: 'hint' }
      ]
    }
  ])
  assert.deepEqual(result.counts, { errors: 2, warnings: 1, infos: 1, hints: 1 })
  assert.deepEqual(
    result.problems.map((problem) => [problem.path, problem.line, problem.column, problem.severity, problem.message]),
    [
      ['src/a.ts', 1, 9, 'error', 'syntax'],
      ['src/a.ts', 2, 1, 'info', 'unnecessary'],
      ['src/a.ts', 2, 1, 'hint', 'hint'],
      ['src/a.ts', 3, 4, 'error', 'bad type'],
      ['src/b.ts', 2, 1, 'warning', 'warn']
    ]
  )
  assert.equal(result.problems[0].source, 'ts')
  assert.equal(result.problems[0].code, '1005')
  assert.equal(result.problems[3].source, '')
  assert.equal(result.problems[4].endLine, 2)
  assert.equal(new Set(result.problems.map((problem) => problem.id)).size, result.problems.length)
})

test('collectProblems tolerates missing markers and paths', () => {
  assert.deepEqual(collectProblems(undefined).counts, { errors: 0, warnings: 0, infos: 0, hints: 0 })
  assert.deepEqual(collectProblems([{ tabId: 't', markers: null }]).problems, [])
})
