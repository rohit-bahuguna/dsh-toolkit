import test from 'node:test'
import assert from 'node:assert/strict'
import { entryNameProblem, folderUploadPart, numberedName } from '../src/picker-helpers.js'

test('entryNameProblem reports required and invalid names', () => {
  assert.equal(entryNameProblem(''), 'required')
  assert.equal(entryNameProblem('notes.txt'), null)
  assert.equal(entryNameProblem('a/b'), 'invalid')
  assert.equal(entryNameProblem('a\\b'), 'invalid')
  assert.equal(entryNameProblem('..'), 'invalid')
  assert.equal(entryNameProblem('line\nbreak'), 'invalid')
  assert.equal(entryNameProblem('x'.repeat(256)), 'invalid')
})

test('folderUploadPart separates the selected folder from the nested path', () => {
  assert.deepEqual(folderUploadPart('project/src/main.js'), { folder: 'project', relative: 'src/main.js' })
  assert.deepEqual(folderUploadPart('project/readme.md'), { folder: 'project', relative: 'readme.md' })
  assert.equal(folderUploadPart('readme.md'), null)
  assert.equal(folderUploadPart(''), null)
  assert.equal(folderUploadPart('../secret/file.txt'), null)
  assert.equal(folderUploadPart('project//file.txt'), null)
})

test('numberedName keeps the first name and numbers collisions', () => {
  assert.equal(numberedName('upload', 0), 'upload')
  assert.equal(numberedName('upload', 1), 'upload (1)')
  assert.equal(numberedName('upload', 12), 'upload (12)')
})
