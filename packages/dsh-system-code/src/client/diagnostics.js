import { useEffect, useMemo, useState } from 'react'
import { collectProblems } from '../shared/problems.js'
import { loadMonaco } from './monaco.js'
import { modelEntry } from './editor-models.js'

const EMPTY = Object.freeze({
  problems: [],
  counts: { errors: 0, warnings: 0, infos: 0, hints: 0 }
})

/** Collect Monaco diagnostics for every open text file tab. */
export function useEditorProblems(tabs) {
  const [monaco, setMonaco] = useState(null)
  const [markerVersion, setMarkerVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    loadMonaco()
      .then((value) => {
        if (!cancelled) setMonaco(value)
      })
      .catch(() => {
        /* language diagnostics are optional; editor surfaces show load errors */
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (monaco === null) return undefined
    let subscription
    try {
      subscription = monaco.editor.onDidChangeMarkers(() => {
        setMarkerVersion((current) => current + 1)
      })
    } catch {
      return undefined
    }
    return () => {
      try {
        subscription.dispose()
      } catch {
        /* markers subscription already disposed */
      }
    }
  }, [monaco])

  return useMemo(() => {
    if (monaco === null) return EMPTY
    const entries = []
    for (const tab of Array.isArray(tabs) ? tabs : []) {
      if (tab === null || tab.kind !== 'file') continue
      const entry = modelEntry(tab.id)
      if (entry === undefined) continue
      let markers
      try {
        markers = monaco.editor.getModelMarkers({ resource: entry.model.uri })
      } catch {
        markers = []
      }
      entries.push({ tabId: tab.id, title: tab.title, path: tab.path, markers })
    }
    return collectProblems(entries)
  }, [tabs, monaco, markerVersion])
}
