/**
 * Wire protocol and shared limits for DSH Code.
 *
 * DSH 0.2.2-rc.5 mounts authenticated Fetch routes below its shared /api
 * channel. Every JSON method below lives at /api/dsh-code/<method>; the
 * connection admits only the owner Peer before a route handler runs.
 */
export const PACKAGE_NAME = 'dsh-system-code'
export const VERSION = '0.1.1'

/** Mounted by DSH's owner-only connection fetch registry. */
export const API_PREFIX = '/api/dsh-code'

/** Browser-facing asset, preview, download, upload and event routes. */
export const STREAM_PREFIX = '/dsh-code'

/** Browser-local settings key required by the product specification. */
export const SETTINGS_KEY = 'dsh-code:settings:v1'

export const API_METHODS = Object.freeze({
  workspaceInfo: 'workspace.info',
  fsList: 'fs.list',
  fsRead: 'fs.read',
  fsSave: 'fs.save',
  fsCreate: 'fs.create',
  fsMkdir: 'fs.mkdir',
  fsRename: 'fs.rename',
  fsDelete: 'fs.delete',
  fsFind: 'fs.find',
  gitStatus: 'git.status',
  gitDiff: 'git.diff',
  gitStage: 'git.stage',
  gitUnstage: 'git.unstage',
  gitDiscard: 'git.discard',
  gitCommit: 'git.commit',
  gitLog: 'git.log',
  gitShow: 'git.show',
  gitBranches: 'git.branches',
  gitBranchCreate: 'git.branch.create',
  gitBranchSwitch: 'git.branch.switch',
  gitFetch: 'git.fetch',
  gitPull: 'git.pull',
  gitPush: 'git.push',
  searchQuery: 'search.query',
  searchReplace: 'search.replace'
})

export const LIMITS = Object.freeze({
  REQUEST_BODY_BYTES: 4 * 1024 * 1024,
  LIST_ENTRIES: 2000,
  TEXT_BYTES: 2 * 1024 * 1024,
  TEXT_TRUNCATED_BYTES: 512 * 1024,
  DIFF_BYTES: 1024 * 1024,
  UPLOAD_BYTES: 100 * 1024 * 1024,
  SEARCH_MATCHES: 1000,
  SEARCH_FILES: 200,
  SEARCH_FILE_BYTES: 1024 * 1024,
  SEARCH_LINE_LENGTH: 10000,
  SEARCH_QUERY_LENGTH: 500,
  SEARCH_FIND_LIMIT: 500,
  FIND_SCAN_LIMIT: 50000,
  COMMIT_MESSAGE_LENGTH: 20000,
  GIT_LOG_PAGE_SIZE: 50,
  GIT_OUTPUT_BYTES: 16 * 1024 * 1024,
  GIT_LOCAL_TIMEOUT_MS: 15000,
  GIT_NETWORK_TIMEOUT_MS: 120000,
  PDF_BYTES: 50 * 1024 * 1024
})

export const ERROR_CODES = Object.freeze([
  'unauthorized',
  'session-not-found',
  'workspace-unavailable',
  'path-invalid',
  'path-outside-workspace',
  'not-found',
  'already-exists',
  'is-directory',
  'not-directory',
  'file-too-large',
  'binary-file',
  'unsupported-encoding',
  'revision-conflict',
  'permission-denied',
  'git-not-found',
  'git-unavailable',
  'git-failed',
  'git-no-upstream',
  'git-dirty-working-tree',
  'validation-failed',
  'request-too-large',
  'too-many-requests',
  'internal-error'
])
