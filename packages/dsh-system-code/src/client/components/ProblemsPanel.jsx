import * as React from 'react'
import { STRINGS, t } from '../strings.js'

const _jsx = React.createElement
import { ErrorIcon, InfoIcon, WarningIcon } from './icons.jsx'

const SEVERITY_LABELS = {
  error: 'problemSeverityError',
  warning: 'problemSeverityWarning',
  info: 'problemSeverityInfo',
  hint: 'problemSeverityHint'
}

function SeverityIcon({ severity }) {
  if (severity === 'error') return <ErrorIcon size={14} />
  if (severity === 'warning') return <WarningIcon size={14} />
  return <InfoIcon size={14} />
}

export function ProblemsPanel({ problems, counts, onSelect }) {
  const items = Array.isArray(problems) ? problems : []
  const summaryCounts = counts ?? { errors: 0, warnings: 0 }
  return (
    <div className="dsh-code-problems" role="region" aria-label={STRINGS.bottomPanelProblems}>
      <div className="dsh-code-problemsSummary" role="status">
        {t('problemsSummary', summaryCounts)}
      </div>
      {items.length === 0 ? (
        <div className="dsh-code-problemsEmpty">{STRINGS.problemsEmpty}</div>
      ) : (
        <ul className="dsh-code-problemList" aria-label={STRINGS.bottomPanelProblems}>
          {items.map((problem) => {
            const severityKey = SEVERITY_LABELS[problem.severity] ?? SEVERITY_LABELS.info
            return (
              <li key={problem.id} className="dsh-code-problemItem">
                <button
                  type="button"
                  className={'dsh-code-problemRow dsh-code-problemRow-' + problem.severity}
                  aria-label={t('problemAriaLabel', {
                    severity: t(severityKey),
                    message: problem.message,
                    path: problem.path,
                    line: problem.line,
                    column: problem.column
                  })}
                  onClick={() => onSelect(problem)}
                >
                  <span className="dsh-code-problemSeverity" aria-hidden="true">
                    <SeverityIcon severity={problem.severity} />
                  </span>
                  <span className="dsh-code-problemContent">
                    <span className="dsh-code-problemMessage">{problem.message}</span>
                    <span className="dsh-code-problemMeta">
                      <span className="dsh-code-problemPath">{problem.path}</span>
                      <span className="dsh-code-problemPosition">
                        {t('problemPosition', { line: problem.line, column: problem.column })}
                      </span>
                      {problem.source !== '' && <span className="dsh-code-problemSource">{problem.source}</span>}
                      {problem.code !== '' && <span className="dsh-code-problemCode">{problem.code}</span>}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="dsh-code-problemsNote">{STRINGS.problemsOpenFilesNote}</div>
    </div>
  )
}
