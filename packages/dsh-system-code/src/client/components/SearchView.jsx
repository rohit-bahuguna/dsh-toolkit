import * as React from 'react'
import { API_METHODS } from '../../shared/protocol.js'
import { api } from '../api.js'
import { STRINGS, t } from '../strings.js'
import { pushErrorToast, pushToast } from '../state.js'
import { noteSessionRefresh } from '../session.js'
import { confirmDialog } from '../dialogs.js'
import { openFile } from '../documents.js'
import { FileGlyph } from './FileGlyph.jsx'
import { WarningIcon } from './icons.jsx'

const { useEffect, useRef, useState } = React

function groupMatches(matches) {
  const groups = new Map()
  for (const match of matches) {
    const list = groups.get(match.path)
    if (list === undefined) groups.set(match.path, [match])
    else list.push(match)
  }
  return groups
}

export function SearchView({ sessionId }) {
  const [query, setQuery] = useState('')
  const [replace, setReplace] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [wholeWord, setWholeWord] = useState(false)
  const [regex, setRegex] = useState(false)
  const [include, setInclude] = useState('')
  const [exclude, setExclude] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [replaceError, setReplaceError] = useState(null)
  const [replacing, setReplacing] = useState(false)
  const [rerun, setRerun] = useState(0)
  const tokenRef = useRef(0)

  useEffect(() => {
    if (query.length === 0) {
      tokenRef.current += 1
      setLoading(false)
      setError(null)
      setResults(null)
      return undefined
    }
    const token = tokenRef.current + 1
    tokenRef.current = token
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      setResults(null)
      const body = {
        sessionId,
        query,
        caseSensitive,
        wholeWord,
        regex
      }
      if (include.length > 0) body.include = include
      if (exclude.length > 0) body.exclude = exclude
      api
        .post(API_METHODS.searchQuery, body, { signal: controller.signal })
        .then((value) => {
          if (tokenRef.current !== token) return
          setResults(value)
          setLoading(false)
        })
        .catch((failure) => {
          if (failure?.name === 'AbortError' || tokenRef.current !== token) return
          setError(failure?.message ?? STRINGS.requestFailed)
          setLoading(false)
        })
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [sessionId, query, caseSensitive, wholeWord, regex, include, exclude, rerun])

  useEffect(() => {
    setReplaceError(null)
  }, [sessionId, query, caseSensitive, wholeWord, regex, include, exclude])

  const groups = results === null ? null : groupMatches(results.matches)
  const canReplace =
    results !== null && results.matches.length > 0 && results.files.length > 0 && !loading && !replacing

  function runReplace() {
    if (results === null || results.matches.length === 0) return
    void (async () => {
      const confirmed = await confirmDialog({
        title: STRINGS.replaceConfirmTitle,
        body: t('replaceConfirmBody', {
          count: results.matches.length,
          files: results.files.length
        }),
        confirmLabel: STRINGS.replaceAllAction,
        tone: 'danger'
      })
      if (!confirmed) return
      setReplacing(true)
      setReplaceError(null)
      const revisions = Object.fromEntries(results.files.map((file) => [file.path, file.revision]))
      const body = {
        sessionId,
        query,
        replacement: replace,
        caseSensitive,
        wholeWord,
        regex,
        revisions
      }
      if (include.length > 0) body.include = include
      if (exclude.length > 0) body.exclude = exclude
      try {
        const value = await api.post(API_METHODS.searchReplace, body)
        const fileCount = new Set(value.files.map((file) => file.path)).size
        pushToast({
          text: t('replaceDone', { count: value.totalReplacements, files: fileCount }),
          tone: 'success'
        })
        noteSessionRefresh(sessionId)
        setReplacing(false)
        setRerun((current) => current + 1)
      } catch (failure) {
        setReplacing(false)
        const message = failure?.message ?? STRINGS.requestFailed
        setReplaceError(message)
        pushErrorToast(t('replaceFailed', { message }))
        setRerun((current) => current + 1)
      }
    })()
  }

  function toggleButton(label, glyph, active, onToggle) {
    return (
      <button
        type="button"
        className={'dsh-code-toggleButton' + (active ? ' dsh-code-toggleButtonActive' : '')}
        aria-label={label}
        aria-pressed={active}
        title={label}
        onClick={() => onToggle(!active)}
      >
        {glyph}
      </button>
    )
  }

  return (
    <div className="dsh-code-searchView">
      <label className="dsh-code-searchField">
        <span className="dsh-code-srOnly">{STRINGS.searchQueryLabel}</span>
        <input
          className="dsh-code-textInput dsh-code-searchInput"
          type="text"
          autoFocus
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label={STRINGS.searchQueryLabel}
          placeholder={STRINGS.searchQueryPlaceholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="dsh-code-searchReplaceRow">
        <input
          className="dsh-code-textInput"
          type="text"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label={STRINGS.replaceInputLabel}
          placeholder={STRINGS.replaceInputPlaceholder}
          value={replace}
          onChange={(event) => setReplace(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && canReplace) {
              event.preventDefault()
              runReplace()
            }
          }}
        />
        <button
          type="button"
          className="dsh-code-button dsh-code-buttonPrimary"
          disabled={!canReplace}
          title={STRINGS.replaceAllAction}
          onClick={runReplace}
        >
          {STRINGS.replaceAllAction}
        </button>
      </div>
      <div className="dsh-code-searchOptions">
        {toggleButton(STRINGS.searchCaseSensitiveLabel, 'Aa', caseSensitive, setCaseSensitive)}
        {toggleButton(STRINGS.searchWholeWordLabel, 'ab', wholeWord, setWholeWord)}
        {toggleButton(STRINGS.searchRegexLabel, '.*', regex, setRegex)}
      </div>
      <div className="dsh-code-searchDetails">
        <input
          className="dsh-code-textInput"
          type="text"
          spellCheck={false}
          aria-label={STRINGS.searchIncludeLabel}
          placeholder={STRINGS.searchIncludePlaceholder}
          value={include}
          onChange={(event) => setInclude(event.target.value)}
        />
        <input
          className="dsh-code-textInput"
          type="text"
          spellCheck={false}
          aria-label={STRINGS.searchExcludeLabel}
          placeholder={STRINGS.searchExcludePlaceholder}
          value={exclude}
          onChange={(event) => setExclude(event.target.value)}
        />
      </div>
      {replaceError !== null && (
        <div className="dsh-code-searchMessage dsh-code-searchError" role="alert">
          <WarningIcon size={14} />
          <span>{t('replaceFailed', { message: replaceError })}</span>
        </div>
      )}
      <div className="dsh-code-searchResults" role="region" aria-label={STRINGS.searchResultsLabel}>
        {query.length === 0 && <div className="dsh-code-searchMessage">{STRINGS.searchNoQuery}</div>}
        {loading && (
          <div className="dsh-code-searchMessage" role="status">
            {STRINGS.searchLoading}
          </div>
        )}
        {error !== null && (
          <div className="dsh-code-searchMessage dsh-code-searchError" role="alert">
            <WarningIcon size={14} />
            <span>{t('searchError', { message: error })}</span>
          </div>
        )}
        {query.length > 0 && !loading && error === null && results !== null && results.matches.length === 0 && (
          <div className="dsh-code-searchMessage">{STRINGS.searchNoResults}</div>
        )}
        {groups !== null &&
          Array.from(groups.entries()).map(([path, matches]) => (
            <div key={path} className="dsh-code-searchGroup" role="group" aria-label={path}>
              <div className="dsh-code-searchFile" title={path}>
                <FileGlyph path={path} />
                <span className="dsh-code-searchFileName">{path}</span>
              </div>
              {matches.map((match, index) => (
                <button
                  key={path + ':' + match.line + ':' + match.column + ':' + index}
                  type="button"
                  className="dsh-code-searchMatch"
                  title={t('searchResultLocation', { line: match.line, column: match.column })}
                  aria-label={
                    t('searchResultLocation', { line: match.line, column: match.column }) + ': ' + match.preview
                  }
                  onClick={() => void openFile(sessionId, path, { line: match.line, column: match.column })}
                >
                  <span className="dsh-code-searchLine">{match.line}</span>
                  <span className="dsh-code-searchPreview">{match.preview}</span>
                </button>
              ))}
            </div>
          ))}
        {results !== null && results.truncated === true && (
          <div className="dsh-code-searchMessage dsh-code-searchNotice" role="status">
            <WarningIcon size={14} />
            <span>{STRINGS.searchTruncated}</span>
          </div>
        )}
      </div>
    </div>
  )
}
