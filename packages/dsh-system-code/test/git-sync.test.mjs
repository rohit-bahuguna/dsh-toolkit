import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { API_METHODS } from '../src/shared/protocol.js'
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

async function commitFile(repo, name, content, message) {
  await mkdir(join(repo, name, '..'), { recursive: true })
  await writeFile(join(repo, name), content)
  git(repo, ['add', '-A', '--', '.'])
  git(repo, ['commit', '-q', '-m', message])
  return git(repo, ['rev-parse', 'HEAD'])
}

async function syncFixture(t) {
  const { directory, workspace } = await makeWorkspace(t)
  setupRepo(workspace)
  await commitFile(workspace, 'a.txt', 'a\n', 'initial')
  const remote = join(directory, 'remote.git')
  git(directory, ['init', '--bare', '-q', '-b', 'main', remote])
  git(workspace, ['remote', 'add', 'origin', remote])
  git(workspace, ['push', '-q', '-u', 'origin', 'main'])
  const other = join(directory, 'other')
  git(directory, ['clone', '-q', remote, other])
  git(other, ['config', 'user.name', 'DSH Code Test'])
  git(other, ['config', 'user.email', 'dsh-code@example.test'])
  return { directory, workspace, remote, other }
}

test('git.fetch and git.pull fast-forward from a local bare remote', async (t) => {
  const { directory, workspace, other } = await syncFixture(t)
  const remoteCommit = await commitFile(other, 'remote.txt', 'remote\n', 'remote change')
  git(other, ['push', '-q', 'origin', 'main'])
  const host = createHost(workspace)
  const call = (method, body = {}) => host.call(method, { sessionId: 's1', ...body })
  const fetched = await call(API_METHODS.gitFetch)
  assert.equal(fetched.status, 200)
  assert.equal(fetched.value.status.behind, 1)
  assert.ok(!fetched.value.summary.includes(directory))
  const pulled = await call(API_METHODS.gitPull)
  assert.equal(pulled.status, 200)
  assert.equal(pulled.value.status.behind, 0)
  assert.equal(await readFile(join(workspace, 'remote.txt'), 'utf8'), 'remote\n')
  assert.equal(git(workspace, ['rev-parse', 'HEAD']), remoteCommit)
  assert.ok(!pulled.value.summary.includes(directory))
})

test('git actions commit and push a local change to the bare remote', async (t) => {
  const { workspace, remote } = await syncFixture(t)
  const host = createHost(workspace)
  const call = (method, body = {}) => host.call(method, { sessionId: 's1', ...body })
  await writeFile(join(workspace, 'a.txt'), 'a changed\n')
  await call(API_METHODS.gitStage, { paths: ['a.txt'] })
  const commit = await call(API_METHODS.gitCommit, { message: 'local change' })
  assert.equal(commit.status, 200)
  const pushed = await call(API_METHODS.gitPush)
  assert.equal(pushed.status, 200)
  assert.equal(pushed.value.status.ahead, 0)
  assert.equal(git(remote, ['rev-parse', 'main']), commit.value.sha)
})

test('git.pull refuses a non-fast-forward pull and leaves the branch intact', async (t) => {
  const { workspace, other } = await syncFixture(t)
  const host = createHost(workspace)
  const call = (method, body = {}) => host.call(method, { sessionId: 's1', ...body })
  await writeFile(join(workspace, 'a.txt'), 'local change\n')
  await call(API_METHODS.gitStage, { paths: ['a.txt'] })
  const local = await call(API_METHODS.gitCommit, { message: 'local change' })
  assert.equal(local.status, 200)
  git(other, ['pull', '-q', '--ff-only'])
  await commitFile(other, 'remote.txt', 'remote\n', 'remote change')
  git(other, ['push', '-q', 'origin', 'main'])
  const localHead = git(workspace, ['rev-parse', 'HEAD'])
  const pulled = await call(API_METHODS.gitPull)
  assert.equal(pulled.status, 422)
  assert.equal(pulled.error.code, 'git-failed')
  assert.match(pulled.error.message, /fast-forward|diverg/i)
  assert.equal(git(workspace, ['rev-parse', 'HEAD']), localHead)
  assert.equal(existsSync(join(workspace, 'remote.txt')), false)
})

test('git.push reports a branch with no upstream', async (t) => {
  const { workspace } = await syncFixture(t)
  const host = createHost(workspace)
  const call = (method, body = {}) => host.call(method, { sessionId: 's1', ...body })
  const created = await call(API_METHODS.gitBranchCreate, { name: 'feature' })
  assert.equal(created.status, 200)
  await writeFile(join(workspace, 'feature.txt'), 'feature\n')
  await call(API_METHODS.gitStage, { paths: ['feature.txt'] })
  await call(API_METHODS.gitCommit, { message: 'feature change' })
  const pushed = await call(API_METHODS.gitPush)
  assert.equal(pushed.status, 422)
  assert.equal(pushed.error.code, 'git-no-upstream')
})
