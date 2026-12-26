import { API_METHODS } from '../shared/protocol.js'
import { api } from './api.js'
import { noteGitRefresh, noteSessionRefresh } from './session.js'
import { pushErrorToast, pushToast } from './state.js'
import { STRINGS, t } from './strings.js'

function repoField(repoRootRel) {
  return repoRootRel === undefined || repoRootRel === null ? {} : { repoRootRel }
}

async function runAction(sessionId, label, method, body, { refreshFiles = false, successText } = {}) {
  try {
    const value = await api.post(method, { sessionId, ...body })
    if (refreshFiles) noteSessionRefresh(sessionId)
    else noteGitRefresh(sessionId)
    if (successText !== undefined) pushToast({ text: successText, tone: 'success' })
    return { ok: true, value }
  } catch (error) {
    const message = error?.message ?? STRINGS.requestFailed
    pushErrorToast(t('gitActionFailed', { action: label, message }))
    return { ok: false, error: message }
  }
}

export function stagePaths(sessionId, repoRootRel, paths) {
  return runAction(sessionId, STRINGS.gitStage, API_METHODS.gitStage, {
    ...repoField(repoRootRel),
    paths
  })
}

export function unstagePaths(sessionId, repoRootRel, paths) {
  return runAction(sessionId, STRINGS.gitUnstage, API_METHODS.gitUnstage, {
    ...repoField(repoRootRel),
    paths
  })
}

export function discardPaths(sessionId, repoRootRel, paths) {
  return runAction(
    sessionId,
    STRINGS.gitDiscard,
    API_METHODS.gitDiscard,
    { ...repoField(repoRootRel), paths },
    { refreshFiles: true }
  )
}

export function commitChanges(sessionId, repoRootRel, message) {
  return runAction(
    sessionId,
    STRINGS.gitCommit,
    API_METHODS.gitCommit,
    { ...repoField(repoRootRel), message },
    { successText: undefined }
  ).then((result) => {
    if (result.ok) {
      const shortSha = String(result.value.sha ?? '').slice(0, 7)
      pushToast({ text: t('commitCommittedToast', { sha: shortSha }), tone: 'success' })
    }
    return result
  })
}

export function fetchRemote(sessionId, repoRootRel) {
  return runAction(sessionId, STRINGS.gitFetch, API_METHODS.gitFetch, repoField(repoRootRel), {
    successText: STRINGS.fetchDone
  })
}

export function pullRemote(sessionId, repoRootRel) {
  return runAction(sessionId, STRINGS.gitPull, API_METHODS.gitPull, repoField(repoRootRel), {
    refreshFiles: true,
    successText: STRINGS.pullDone
  })
}

export function pushRemote(sessionId, repoRootRel) {
  return runAction(sessionId, STRINGS.gitPush, API_METHODS.gitPush, repoField(repoRootRel), {
    successText: STRINGS.pushDone
  })
}

export function createBranch(sessionId, repoRootRel, name) {
  return runAction(
    sessionId,
    STRINGS.gitBranchCreate,
    API_METHODS.gitBranchCreate,
    { ...repoField(repoRootRel), name },
    { successText: t('branchCreatedToast', { branch: name }) }
  )
}

export function switchBranch(sessionId, repoRootRel, name) {
  return runAction(
    sessionId,
    STRINGS.gitBranchSwitch,
    API_METHODS.gitBranchSwitch,
    { ...repoField(repoRootRel), name },
    { refreshFiles: true, successText: t('branchSwitchedToast', { branch: name }) }
  )
}

export async function loadBranches(sessionId, repoRootRel) {
  return api.post(API_METHODS.gitBranches, { sessionId, ...repoField(repoRootRel) })
}

export async function loadHistory(sessionId, repoRootRel, { cursor, limit = 50 } = {}) {
  const body = { sessionId, limit, ...repoField(repoRootRel) }
  if (cursor !== undefined && cursor !== null) body.cursor = cursor
  return api.post(API_METHODS.gitLog, body)
}
