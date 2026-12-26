/** Pure diagnostic normalization used by the Problems panel and unit tests. */

export const PROBLEM_SEVERITY = Object.freeze({
  error: 8,
  warning: 4,
  info: 2,
  hint: 1
})

export function problemSeverityName(severity) {
  if (severity === PROBLEM_SEVERITY.error) return 'error'
  if (severity === PROBLEM_SEVERITY.warning) return 'warning'
  if (severity === PROBLEM_SEVERITY.hint) return 'hint'
  return 'info'
}

export function problemCodeText(code) {
  if (code === null || code === undefined) return ''
  if (typeof code === 'object' && typeof code.value === 'string') return code.value
  return String(code)
}

function compareText(left, right) {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

/**
 * Normalize Monaco markers from open file tabs into sorted Problem rows.
 * entries: [{ tabId, title, path, markers: MonacoMarker[] }]
 */
export function collectProblems(entries) {
  const counts = { errors: 0, warnings: 0, infos: 0, hints: 0 }
  const problems = []
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (entry === null || typeof entry !== 'object') continue
    const markers = Array.isArray(entry.markers) ? entry.markers : []
    for (let index = 0; index < markers.length; index += 1) {
      const marker = markers[index]
      if (marker === null || typeof marker !== 'object') continue
      const severity = problemSeverityName(marker.severity)
      if (severity === 'error') counts.errors += 1
      else if (severity === 'warning') counts.warnings += 1
      else if (severity === 'hint') counts.hints += 1
      else counts.infos += 1
      const line = Number.isFinite(marker.startLineNumber) ? marker.startLineNumber : 1
      const column = Number.isFinite(marker.startColumn) ? marker.startColumn : 1
      const endLine = Number.isFinite(marker.endLineNumber) ? marker.endLineNumber : line
      const endColumn = Number.isFinite(marker.endColumn) ? marker.endColumn : column
      const path = typeof entry.path === 'string' ? entry.path : ''
      problems.push({
        id:
          entry.tabId +
          ':' +
          line +
          ':' +
          column +
          ':' +
          endLine +
          ':' +
          endColumn +
          ':' +
          marker.severity +
          ':' +
          index,
        tabId: entry.tabId,
        title: typeof entry.title === 'string' ? entry.title : path,
        path,
        severity,
        severityValue: Number.isFinite(marker.severity) ? marker.severity : 0,
        line,
        column,
        endLine,
        endColumn,
        message: typeof marker.message === 'string' ? marker.message : '',
        source: typeof marker.source === 'string' ? marker.source : '',
        code: problemCodeText(marker.code)
      })
    }
  }
  problems.sort(
    (left, right) =>
      compareText(left.path, right.path) ||
      left.line - right.line ||
      left.column - right.column ||
      right.severityValue - left.severityValue ||
      compareText(left.message, right.message)
  )
  return { problems, counts }
}
