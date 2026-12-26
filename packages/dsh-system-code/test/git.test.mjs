import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { API_METHODS } from '../src/shared/protocol.js'
import { groupGitFiles } from '../src/shared/git-status.js'
import { makeWorkspace, createHost } from './helpers.mjs'

const ENV = {
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  GIT_AUTHOR_NAME: 'DSH Code Test',
  GIT_AUTHOR_EMAIL: 'dsh-code@example.test',
  GIT_COMMITTER_NAME: 'DSH Code Test',
  GIT_COMMITTER_EMAIL: 'dsh-code@example.test'
}

function git(cwd, args) {
  return execFileSync('git', args, { cwd, env: ENV, encoding: 'utf8' }).trim()
}

function setupRepo(directory) {
  git(directory, ['init', '-q', '-b', 'main'])
  git(directory, ['config', 'user.name', 'DSH Code Test'])
  git(directory, ['config', 'user.email', 'dsh-code@example.test'])
}

async function commitFiles(repo, files, message) {
  for (const [name, content] of Object.entries(files)) {
    const full = join(repo, name)
    await mkdir(join(full, '..'), { recursive: true })
    await writeFile(full, content)
  }
  git(repo, ['add', '-A', '--', '.'])
  git(repo, ['commit', '-q', '-m', message])
  return git(repo, ['rev-parse', 'HEAD'])
}

test('git.status groups unstaged, staged, untracked, deleted and renamed files from porcelain v2', async (t) => {
  const { workspace } = await makeWorkspace(t)
  setupRepo(workspace)
  await commitFiles(
    workspace,
    {
      'tracked.txt': 'one\n',
      'delete-me.txt': 'delete\n',
      'rename-me.txt': 'rename\n',
      'spaces file.txt': 'spaces\n',
      'café.txt': 'cafe\n',
      'binary.bin': Buffer.from([0, 1, 2])
    },
    'initial'
  )
  await writeFile(join(workspace, 'tracked.txt'), 'one\nmodified\n')
  await writeFile(join(workspace, 'spaces file.txt'), 'spaces changed\n')
  git(workspace, ['add', '--', 'spaces file.txt'])
  await writeFile(join(workspace, 'café.txt'), 'cafe staged\n')
  git(workspace, ['add', '--', 'café.txt'])
  await writeFile(join(workspace, 'café.txt'), 'cafe staged and unstaged\n')
  git(workspace, ['mv', 'rename-me.txt', 'renamed.txt'])
  await rm(join(workspace, 'delete-me.txt'))
  await writeFile(join(workspace, 'untracked.txt'), 'new\n')
  await writeFile(join(workspace, 'binary.bin'), Buffer.from([0, 9, 8]))
  const host = createHost(workspace)
  const result = await host.call(API_METHODS.gitStatus, { sessionId: 's1' })
  assert.equal(result.status, 200)
  assert.equal(result.value.repos.length, 1)
  const repo = result.value.repos[0]
  assert.equal(repo.rootRel, '')
  assert.equal(repo.name, 'workspace')
  assert.equal(repo.branch, 'main')
  assert.equal(repo.detached, false)
  assert.equal(repo.unborn, false)
  assert.equal(result.value.selected, '')
  const groups = groupGitFiles(repo.files)
  assert.deepEqual(groups.staged.map((file) => file.path).sort(), ['café.txt', 'renamed.txt', 'spaces file.txt'])
  assert.deepEqual(groups.unstaged.map((file) => file.path).sort(), [
    'binary.bin',
    'café.txt',
    'delete-me.txt',
    'tracked.txt'
  ])
  assert.deepEqual(
    groups.untracked.map((file) => file.path),
    ['untracked.txt']
  )
  assert.deepEqual(groups.conflicts, [])
  const rename = groups.staged.find((file) => file.path === 'renamed.txt')
  assert.equal(rename.origPath, 'rename-me.txt')
})

test('git.diff resolves unstaged, staged, untracked, deleted, rename, binary and commit content', async (t) => {
  const { workspace } = await makeWorkspace(t)
  setupRepo(workspace)
  const first = await commitFiles(
    workspace,
    {
      'tracked.txt': 'one\ntwo\n',
      'delete-me.txt': 'delete\n',
      'rename-me.txt': 'rename\n',
      'added.txt': 'added\n',
      'binary.bin': Buffer.from([0, 1, 2]),
      'large.txt': 'small\n'
    },
    'initial'
  )
  const second = await commitFiles(workspace, { 'tracked.txt': 'one\ntwo\nthree\n' }, 'second')
  await writeFile(join(workspace, 'tracked.txt'), 'one\ntwo\nthree\nfour\n')
  await writeFile(join(workspace, 'added.txt'), 'added\nstaged\n')
  git(workspace, ['add', '--', 'added.txt'])
  git(workspace, ['mv', 'rename-me.txt', 'renamed.txt'])
  await rm(join(workspace, 'delete-me.txt'))
  await writeFile(join(workspace, 'untracked.txt'), 'new file\n')
  await writeFile(join(workspace, 'binary.bin'), Buffer.from([0, 3, 4]))
  await writeFile(join(workspace, 'large.txt'), 'x'.repeat(1024 * 1024 + 10))
  const host = createHost(workspace)
  const callDiff = (body) => host.call(API_METHODS.gitDiff, { sessionId: 's1', ...body })

  const unstaged = await callDiff({ path: 'tracked.txt', mode: 'unstaged' })
  assert.equal(unstaged.status, 200)
  assert.equal(unstaged.value.old.label, 'Index')
  assert.equal(unstaged.value.new.label, 'Working Tree')
  assert.equal(unstaged.value.old.text, 'one\ntwo\nthree\n')
  assert.equal(unstaged.value.new.text, 'one\ntwo\nthree\nfour\n')
  assert.equal(unstaged.value.added, 1)
  assert.equal(unstaged.value.removed, 0)

  const staged = await callDiff({ path: 'added.txt', mode: 'staged' })
  assert.equal(staged.value.old.label, 'HEAD')
  assert.equal(staged.value.new.label, 'Index')
  assert.equal(staged.value.old.text, 'added\n')
  assert.equal(staged.value.new.text, 'added\nstaged\n')

  const stagedRename = await callDiff({ path: 'renamed.txt', oldPath: 'rename-me.txt', mode: 'staged' })
  assert.equal(stagedRename.value.path, 'renamed.txt')
  assert.equal(stagedRename.value.oldPath, 'rename-me.txt')
  assert.equal(stagedRename.value.old.text, 'rename\n')
  assert.equal(stagedRename.value.new.text, 'rename\n')

  const untracked = await callDiff({ path: 'untracked.txt', mode: 'unstaged' })
  assert.equal(untracked.value.old.text, '')
  assert.equal(untracked.value.new.text, 'new file\n')

  const deleted = await callDiff({ path: 'delete-me.txt', mode: 'unstaged' })
  assert.equal(deleted.value.old.text, 'delete\n')
  assert.equal(deleted.value.new.text, '')

  const binary = await callDiff({ path: 'binary.bin', mode: 'unstaged' })
  assert.equal(binary.value.binary, true)
  assert.equal(binary.value.old.text, undefined)
  assert.equal(binary.value.new.text, undefined)

  const truncated = await callDiff({ path: 'large.txt', mode: 'unstaged' })
  assert.equal(truncated.value.truncated, true)
  assert.equal(truncated.value.new.truncated, true)
  assert.equal(truncated.value.new.text, undefined)

  const commitDiff = await callDiff({ path: 'tracked.txt', mode: 'commit', commit: second })
  assert.equal(commitDiff.value.old.label, 'Parent')
  assert.equal(commitDiff.value.new.label, 'Commit')
  assert.equal(commitDiff.value.old.text, 'one\ntwo\n')
  assert.equal(commitDiff.value.new.text, 'one\ntwo\nthree\n')
  assert.equal(commitDiff.value.added, 1)
  assert.equal(commitDiff.value.removed, 0)

  const rootCommitDiff = await callDiff({ path: 'binary.bin', mode: 'commit', commit: first })
  assert.equal(rootCommitDiff.value.old.text, undefined)
  assert.equal(rootCommitDiff.value.binary, true)
})

test('git actions stage, unstage, discard and commit safely', async (t) => {
  const { workspace } = await makeWorkspace(t)
  setupRepo(workspace)
  await commitFiles(workspace, { 'tracked.txt': 'original\n' }, 'initial')
  const host = createHost(workspace)
  const call = (method, body) => host.call(method, { sessionId: 's1', ...body })

  await writeFile(join(workspace, 'tracked.txt'), 'changed\n')
  let result = await call(API_METHODS.gitStage, { paths: ['tracked.txt'] })
  assert.equal(result.status, 200)
  assert.equal(result.value.status.files.find((file) => file.path === 'tracked.txt').indexStatus, 'M')
  result = await call(API_METHODS.gitUnstage, { paths: ['tracked.txt'] })
  assert.equal(result.status, 200)
  assert.equal(result.value.status.files.find((file) => file.path === 'tracked.txt').indexStatus, null)
  assert.equal(result.value.status.files.find((file) => file.path === 'tracked.txt').worktreeStatus, 'M')

  result = await call(API_METHODS.gitDiscard, { paths: ['tracked.txt'] })
  assert.equal(result.status, 200)
  assert.equal(await readFile(join(workspace, 'tracked.txt'), 'utf8'), 'original\n')

  await writeFile(join(workspace, 'untracked.txt'), 'temporary\n')
  result = await call(API_METHODS.gitDiscard, { paths: ['untracked.txt'] })
  assert.equal(result.status, 200)
  assert.equal(existsSync(join(workspace, 'untracked.txt')), false)

  await writeFile(join(workspace, 'tracked.txt'), 'staged only\n')
  await call(API_METHODS.gitStage, { paths: ['tracked.txt'] })
  const stagedDiscard = await call(API_METHODS.gitDiscard, { paths: ['tracked.txt'] })
  assert.equal(stagedDiscard.status, 422)
  assert.equal(await readFile(join(workspace, 'tracked.txt'), 'utf8'), 'staged only\n')
  await call(API_METHODS.gitUnstage, { paths: ['tracked.txt'] })
  await call(API_METHODS.gitDiscard, { paths: ['tracked.txt'] })

  const noStaged = await call(API_METHODS.gitCommit, { message: 'nothing' })
  assert.equal(noStaged.status, 422)
  await writeFile(join(workspace, 'tracked.txt'), 'commit me\n')
  await call(API_METHODS.gitStage, { paths: ['tracked.txt'] })
  const blank = await call(API_METHODS.gitCommit, { message: '   ' })
  assert.equal(blank.status, 422)
  const committed = await call(API_METHODS.gitCommit, { message: 'Update tracked file' })
  assert.equal(committed.status, 200)
  assert.match(committed.value.sha, /^[0-9a-f]{40}$/)
  assert.equal(committed.value.status.files.length, 0)
  assert.equal(await readFile(join(workspace, 'tracked.txt'), 'utf8'), 'commit me\n')
})

test('git actions handle an unborn repository and the initial commit', async (t) => {
  const { workspace } = await makeWorkspace(t)
  setupRepo(workspace)
  const host = createHost(workspace)
  const call = (method, body) => host.call(method, { sessionId: 's1', ...body })
  let status = await call(API_METHODS.gitStatus, {})
  assert.equal(status.value.repos[0].unborn, true)
  assert.equal(status.value.repos[0].branch, 'main')
  const logBefore = await call(API_METHODS.gitLog, {})
  assert.equal(logBefore.status, 200)
  assert.deepEqual(logBefore.value.commits, [])
  await writeFile(join(workspace, 'first.txt'), 'first\n')
  const stage = await call(API_METHODS.gitStage, { paths: ['first.txt'] })
  assert.equal(stage.status, 200)
  const unstage = await call(API_METHODS.gitUnstage, { paths: ['first.txt'] })
  assert.equal(unstage.status, 200)
  await call(API_METHODS.gitStage, { paths: ['first.txt'] })
  const commit = await call(API_METHODS.gitCommit, { message: 'First commit' })
  assert.equal(commit.status, 200)
  status = await call(API_METHODS.gitStatus, {})
  assert.equal(status.value.repos[0].unborn, false)
  const log = await call(API_METHODS.gitLog, {})
  assert.equal(log.value.commits.length, 1)
  assert.equal(log.value.commits[0].summary, 'First commit')
})

test('git.log paginates and git.show returns metadata and changed files', async (t) => {
  const { workspace } = await makeWorkspace(t)
  setupRepo(workspace)
  const first = await commitFiles(workspace, { 'first.txt': 'first\n' }, 'First commit')
  const second = await commitFiles(workspace, { 'second.txt': 'second\n' }, 'Second commit')
  const host = createHost(workspace)
  const call = (method, body) => host.call(method, { sessionId: 's1', ...body })
  const page = await call(API_METHODS.gitLog, { limit: 1 })
  assert.equal(page.status, 200)
  assert.equal(page.value.commits.length, 1)
  assert.equal(page.value.commits[0].sha, second)
  assert.equal(page.value.nextCursor, '1')
  const next = await call(API_METHODS.gitLog, { limit: 1, cursor: '1' })
  assert.equal(next.value.commits.length, 1)
  assert.equal(next.value.commits[0].sha, first)
  assert.equal(next.value.nextCursor, null)
  const show = await call(API_METHODS.gitShow, { commit: second })
  assert.equal(show.status, 200)
  assert.equal(show.value.commit.sha, second)
  assert.equal(show.value.commit.summary, 'Second commit')
  assert.deepEqual(show.value.files, [{ path: 'second.txt', oldPath: null, status: 'A' }])
  const root = await call(API_METHODS.gitShow, { commit: first })
  assert.equal(root.value.files[0].path, 'first.txt')
})

test('git branches create and switch, refuse dirty switching and validate names', async (t) => {
  const { workspace } = await makeWorkspace(t)
  setupRepo(workspace)
  await commitFiles(workspace, { 'tracked.txt': 'one\n' }, 'initial')
  const host = createHost(workspace)
  const call = (method, body) => host.call(method, { sessionId: 's1', ...body })
  const invalid = await call(API_METHODS.gitBranchCreate, { name: '../bad' })
  assert.equal(invalid.status, 422)
  const created = await call(API_METHODS.gitBranchCreate, { name: 'feature' })
  assert.equal(created.status, 200)
  assert.equal(created.value.status.branch, 'feature')
  const duplicate = await call(API_METHODS.gitBranchCreate, { name: 'feature' })
  assert.equal(duplicate.status, 409)
  const branches = await call(API_METHODS.gitBranches, {})
  assert.equal(branches.status, 200)
  assert.equal(branches.value.current, 'feature')
  assert.deepEqual(branches.value.branches.map((branch) => branch.name).sort(), ['feature', 'main'])
  const switched = await call(API_METHODS.gitBranchSwitch, { name: 'main' })
  assert.equal(switched.status, 200)
  await writeFile(join(workspace, 'tracked.txt'), 'dirty\n')
  const dirty = await call(API_METHODS.gitBranchSwitch, { name: 'feature' })
  assert.equal(dirty.status, 409)
  assert.equal(dirty.error.code, 'git-dirty-working-tree')
  git(workspace, ['checkout', '--', 'tracked.txt'])
  git(workspace, ['checkout', '--detach', 'HEAD'])
  const detached = await call(API_METHODS.gitStatus, {})
  assert.equal(detached.value.repos[0].detached, true)
  assert.equal(detached.value.repos[0].branch, null)
  const back = await call(API_METHODS.gitBranchSwitch, { name: 'main' })
  assert.equal(back.status, 200)
})

test('git reports an empty repository list for a non-git workspace', async (t) => {
  const { workspace } = await makeWorkspace(t)
  const host = createHost(workspace)
  const result = await host.call(API_METHODS.gitStatus, { sessionId: 's1' })
  assert.equal(result.status, 200)
  assert.deepEqual(result.value, { repos: [], selected: null })
})

test('git discovers nested repositories and maps their files to workspace-relative paths', async (t) => {
  const { workspace } = await makeWorkspace(t)
  setupRepo(workspace)
  await commitFiles(workspace, { 'root.txt': 'root\n' }, 'root initial')
  const nested = join(workspace, 'nested')
  await mkdir(nested)
  setupRepo(nested)
  await commitFiles(nested, { 'nested.txt': 'nested\n' }, 'nested initial')
  await writeFile(join(workspace, 'root.txt'), 'changed\n')
  await writeFile(join(nested, 'nested.txt'), 'changed nested\n')
  const host = createHost(workspace)
  const result = await host.call(API_METHODS.gitStatus, { sessionId: 's1' })
  assert.equal(result.status, 200)
  assert.deepEqual(result.value.repos.map((repo) => repo.rootRel).sort(), ['', 'nested'])
  assert.equal(result.value.selected, '')
  const rootRepo = result.value.repos.find((repo) => repo.rootRel === '')
  const nestedRepo = result.value.repos.find((repo) => repo.rootRel === 'nested')
  assert.ok(rootRepo.files.some((file) => file.path === 'root.txt'))
  assert.ok(!rootRepo.files.some((file) => file.path.startsWith('nested/')))
  assert.ok(nestedRepo.files.some((file) => file.path === 'nested/nested.txt'))
  const diff = await host.call(API_METHODS.gitDiff, {
    sessionId: 's1',
    repoRootRel: 'nested',
    path: 'nested/nested.txt',
    mode: 'unstaged'
  })
  assert.equal(diff.status, 200)
  assert.equal(diff.value.path, 'nested/nested.txt')
  assert.equal(diff.value.new.text, 'changed nested\n')
})

test('git uses the outer repository root for a workspace that is a subdirectory', async (t) => {
  const { directory, workspace } = await makeWorkspace(t)
  const outer = join(directory, 'outer')
  await mkdir(outer)
  setupRepo(outer)
  const workspaceRoot = join(outer, 'workspace')
  await mkdir(workspaceRoot)
  await commitFiles(outer, { 'workspace/inside.txt': 'inside\n', 'outside.txt': 'outside\n' }, 'initial')
  await writeFile(join(workspaceRoot, 'inside.txt'), 'changed\n')
  const host = createHost(workspaceRoot)
  const result = await host.call(API_METHODS.gitStatus, { sessionId: 's1' })
  assert.equal(result.status, 200)
  assert.equal(result.value.repos.length, 1)
  const repo = result.value.repos[0]
  assert.equal(repo.rootRel, '..')
  assert.deepEqual(
    repo.files.map((file) => file.path),
    ['inside.txt']
  )
  const diff = await host.call(API_METHODS.gitDiff, {
    sessionId: 's1',
    repoRootRel: '..',
    path: 'inside.txt',
    mode: 'unstaged'
  })
  assert.equal(diff.status, 200)
  assert.equal(diff.value.old.text, 'inside\n')
  assert.equal(diff.value.new.text, 'changed\n')
  assert.ok(workspace.length > 0 && directory.length > 0)
})
