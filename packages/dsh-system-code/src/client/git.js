import { API_METHODS } from '../shared/protocol.js'
import { api } from './api.js'
import { getSessionState, updateSession } from './session.js'
import { STRINGS } from './strings.js'

const sequence = new Map()
const inflight = new Map()

/** Pick the selected repository, honoring a user override while it still exists. */
export function selectedRepoOf(state) {
  const repos = state.git.repos
  if (repos.length === 0) return null
  if (state.repoSelection !== null) {
    const chosen = repos.find((repo) => repo.rootRel === state.repoSelection)
    if (chosen !== undefined) return chosen
  }
  return repos.find((repo) => repo.rootRel === state.git.selected) ?? repos[0]
}

export function gitRepoLabel(repo) {
  return repo.name
}

/**
 * Reload git.status for a session. Background refreshes store English errors on
 * the session rather than throwing; callers inspect the returned result.
 */
export async function refreshGitStatus(sessionId, { signal } = {}) {
  const current = inflight.get(sessionId)
  if (current !== undefined) return current
  const ticket = (sequence.get(sessionId) ?? 0) + 1
  sequence.set(sessionId, ticket)
  updateSession(sessionId, (state) => ({
    ...state,
    git: { ...state.git, loading: true, error: null }
  }))
  const task = (async () => {
    try {
      const value = await api.post(API_METHODS.gitStatus, { sessionId }, { signal })
      if (sequence.get(sessionId) !== ticket) return { ok: true, stale: true }
      updateSession(sessionId, (state) => {
        const rootRels = new Set(value.repos.map((repo) => repo.rootRel))
        const repoSelection =
          state.repoSelection !== null && rootRels.has(state.repoSelection) ? state.repoSelection : null
        return {
          ...state,
          repoSelection,
          git: {
            loading: false,
            loaded: true,
            error: null,
            repos: value.repos,
            selected: value.selected
          }
        }
      })
      return { ok: true, value }
    } catch (error) {
      if (error?.name === 'AbortError') return { ok: false, aborted: true }
      if (sequence.get(sessionId) !== ticket) return { ok: false, stale: true }
      const message = error?.message ?? STRINGS.requestFailed
      updateSession(sessionId, (state) => ({
        ...state,
        git: {
          ...state.git,
          loading: false,
          loaded: true,
          error: message
        }
      }))
      return { ok: false, error: message }
    } finally {
      inflight.delete(sessionId)
    }
  })()
  inflight.set(sessionId, task)
  return task
}

export function clearGitStatus(sessionId) {
  updateSession(sessionId, (state) => ({
    ...state,
    git: { loading: false, loaded: true, error: null, repos: [], selected: null },
    repoSelection: null
  }))
}

/** The current git status snapshot, used by background refresh callers. */
export function currentGit(sessionId) {
  return getSessionState(sessionId).git
}
