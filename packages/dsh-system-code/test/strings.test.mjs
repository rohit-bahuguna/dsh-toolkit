import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STRINGS, formatString, t } from '../src/client/strings.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CJK =
  /[\u2e80-\u2eff\u2f00-\u2fdf\u3040-\u30ff\u3100-\u312f\u31a0-\u31bf\u3400-\u4dbf\u4e00-\u9fff\ua960-\ua97f\uac00-\ud7af\uf900-\ufaff]/

function sourceFiles(directory, files = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) sourceFiles(path, files)
    else if (['.js', '.jsx', '.mjs'].includes(extname(entry.name))) files.push(path)
  }
  return files
}

test('no CJK characters appear in client, host or shared source copy', () => {
  for (const file of sourceFiles(join(root, 'src'))) {
    const text = readFileSync(file, 'utf8')
    assert.equal(CJK.test(text), false, file + ' contains CJK characters')
  }
  const built = join(root, 'client.js')
  if (existsSync(built)) {
    assert.equal(CJK.test(readFileSync(built, 'utf8')), false, 'client.js contains CJK characters')
  }
})

test('required English empty states and settings copy exist verbatim', () => {
  assert.equal(STRINGS.chooseFile, 'Choose a file from Explorer to start.')
  assert.equal(STRINGS.directoryListingTruncated, 'Directory listing truncated.')
  assert.equal(STRINGS.binaryFileCannotDisplay, 'Binary file cannot be displayed as text.')
  assert.ok(STRINGS.notGitRepository.startsWith('This workspace is not a Git repository.'))
  assert.equal(STRINGS.noUncommittedChanges, 'No uncommitted changes. The working tree is clean.')
  assert.ok(STRINGS.fileChangedOnDisk.startsWith('File changed on disk. Reload or save your edits'))
  assert.equal(
    STRINGS.securityNote,
    'DSH Code reads and writes files in the active workspace with your DSH owner permissions. Changes in the workbench are real file changes; Git actions are explicit.'
  )
  assert.equal(STRINGS.placementDefaultHint, 'Default: Right-side dock')
  assert.equal(STRINGS.sidebarEntryLabel, 'Code')
  assert.equal(STRINGS.bottomPanelProblems, 'Problems')
  assert.equal(STRINGS.problemsEmpty, 'No problems were detected in open files.')
})

test('settings dialogs describe only placements A to D', () => {
  for (const key of ['placementDockTitle', 'placementFloatingTitle', 'placementDrawerTitle', 'placementTabTitle']) {
    assert.ok(STRINGS[key])
  }
  assert.equal('placementSidebarTitle' in STRINGS, false)
  assert.equal(STRINGS.placementDockTitle.startsWith('A'), true)
  assert.equal(STRINGS.placementFloatingTitle.startsWith('B'), true)
  assert.equal(STRINGS.placementDrawerTitle.startsWith('C'), true)
  assert.equal(STRINGS.placementTabTitle.startsWith('D'), true)
})

test('formatString replaces known placeholders and leaves unknown names visible', () => {
  assert.equal(
    formatString('Version {version} of {name}', { version: '0.1.0', name: 'DSH Code' }),
    'Version 0.1.0 of DSH Code'
  )
  assert.equal(formatString('Hello {unknown}', { name: 'x' }), 'Hello {unknown}')
  assert.equal(formatString('No placeholders', undefined), 'No placeholders')
  assert.equal(t('appName'), 'DSH Code')
  assert.equal(t('aboutVersion', { version: '0.1.0' }), 'Version 0.1.0')
  assert.equal(t('missing-key'), 'missing-key')
})
