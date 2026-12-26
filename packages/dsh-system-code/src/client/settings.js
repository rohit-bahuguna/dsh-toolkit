import { SETTINGS_KEY } from '../shared/protocol.js'

export const PLACEMENTS = Object.freeze(['dock', 'floating', 'drawer', 'tab'])
export const DIFF_STYLES = Object.freeze(['auto', 'inline', 'split'])
export const FONT_SIZE_MIN = 10
export const FONT_SIZE_MAX = 24
export const DEFAULT_VIEWPORT = Object.freeze({ width: 1280, height: 800 })

const FLOATING_DEFAULTS = Object.freeze({
  x: 504,
  y: 64,
  width: 760,
  height: 540,
  minimized: false,
  custom: false
})

export const DEFAULT_SETTINGS = Object.freeze({
  placement: 'dock',
  dockWidth: 640,
  drawerHeight: 320,
  floating: FLOATING_DEFAULTS,
  diffStyle: 'auto',
  fontSize: 13,
  wordWrap: 'off',
  autoRefresh: true,
  sidebarVisible: true,
  sidebarWidth: 220,
  bottomPanelVisible: false,
  bottomPanelHeight: 200
})

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum)
}

export function normalizeViewport(viewport) {
  if (viewport === null || typeof viewport !== 'object') return DEFAULT_VIEWPORT
  const width = isFiniteNumber(viewport.width) && viewport.width > 0 ? viewport.width : DEFAULT_VIEWPORT.width
  const height = isFiniteNumber(viewport.height) && viewport.height > 0 ? viewport.height : DEFAULT_VIEWPORT.height
  return { width, height }
}

/**
 * Fit a floating window rectangle inside the viewport while leaving room for
 * the chat composer below its default position.
 */
export function floatingBounds(viewport = DEFAULT_VIEWPORT) {
  const { width: viewportWidth, height: viewportHeight } = normalizeViewport(viewport)
  const minWidth = Math.min(360, Math.max(160, viewportWidth - 16))
  const minHeight = Math.min(280, Math.max(160, viewportHeight - 16))
  return {
    minWidth,
    minHeight,
    maxWidth: Math.max(minWidth, viewportWidth - 8),
    maxHeight: Math.max(minHeight, viewportHeight - 8)
  }
}

export function fitFloatingGeometry(rect, viewport = DEFAULT_VIEWPORT) {
  const { width: viewportWidth, height: viewportHeight } = normalizeViewport(viewport)
  const {
    minWidth: minimumWidth,
    minHeight: minimumHeight,
    maxWidth: maximumWidth,
    maxHeight: maximumHeight
  } = floatingBounds(viewport)
  const width = clamp(isFiniteNumber(rect.width) ? rect.width : 760, minimumWidth, maximumWidth)
  const height = clamp(isFiniteNumber(rect.height) ? rect.height : 540, minimumHeight, maximumHeight)
  const maxX = Math.max(0, viewportWidth - width)
  const maxY = Math.max(0, viewportHeight - height)
  const x = clamp(isFiniteNumber(rect.x) ? rect.x : maxX, 0, maxX)
  const y = clamp(isFiniteNumber(rect.y) ? rect.y : 64, 0, maxY)
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height)
  }
}

function rectanglesIntersect(left, right) {
  return (
    left.x < right.x + right.width &&
    left.x + left.width > right.x &&
    left.y < right.y + right.height &&
    left.y + left.height > right.y
  )
}

/**
 * Default floating geometry must leave the chat composer visible. When the
 * candidate rectangle would cover the composer, first shorten the window's
 * bottom edge above it; if that would be too small, try the narrow strip right
 * of the composer or the space below it. User-moved geometry is not changed.
 */
export function avoidComposerRect(geometry, composer, viewport = DEFAULT_VIEWPORT) {
  if (composer === null || composer === undefined) return geometry
  if (!rectanglesIntersect(geometry, composer)) return geometry
  const { width: viewportWidth, height: viewportHeight } = normalizeViewport(viewport)
  const gap = 8
  const aboveHeight = Math.floor(composer.y - gap - geometry.y)
  if (aboveHeight >= 280) {
    return fitFloatingGeometry({ ...geometry, height: aboveHeight }, viewport)
  }
  const rightStart = Math.ceil(composer.x + composer.width + gap)
  const rightWidth = Math.floor(viewportWidth - gap - rightStart)
  if (rightWidth >= 360) {
    const candidate = fitFloatingGeometry(
      { ...geometry, x: rightStart, width: Math.min(geometry.width, rightWidth) },
      viewport
    )
    if (!rectanglesIntersect(candidate, composer)) return candidate
  }
  const belowTop = Math.ceil(composer.y + composer.height + gap)
  const belowHeight = Math.floor(viewportHeight - gap - belowTop)
  if (belowHeight >= 280) {
    return fitFloatingGeometry({ ...geometry, y: belowTop, height: belowHeight }, viewport)
  }
  return geometry
}

/** Default floating geometry: right side, below the app header, composer left visible. */
export function defaultFloatingGeometry(viewport = DEFAULT_VIEWPORT) {
  const { width: viewportWidth, height: viewportHeight } = normalizeViewport(viewport)
  const width = Math.min(760, Math.max(160, viewportWidth - 32))
  const height = Math.min(640, Math.max(160, viewportHeight - 260))
  return fitFloatingGeometry({ x: Math.max(0, viewportWidth - width - 16), y: 64, width, height }, viewport)
}

function sanitizeFloating(value, viewport) {
  const source = value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {}
  const minimized = typeof source.minimized === 'boolean' ? source.minimized : FLOATING_DEFAULTS.minimized
  const custom = source.custom === true
  if (!custom) {
    return { ...defaultFloatingGeometry(viewport), minimized, custom: false }
  }
  const fallback = defaultFloatingGeometry(viewport)
  const fit = fitFloatingGeometry(
    {
      x: isFiniteNumber(source.x) ? source.x : fallback.x,
      y: isFiniteNumber(source.y) ? source.y : fallback.y,
      width: isFiniteNumber(source.width) ? source.width : fallback.width,
      height: isFiniteNumber(source.height) ? source.height : fallback.height
    },
    viewport
  )
  return { ...fit, minimized, custom: true }
}

/**
 * Validate any stored settings shape. Invalid fields fall back individually to
 * their defaults, and floating geometry is fitted to the current viewport.
 */
export function sanitizeSettings(raw, viewport = DEFAULT_VIEWPORT) {
  const source = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  return {
    placement: PLACEMENTS.includes(source.placement) ? source.placement : DEFAULT_SETTINGS.placement,
    dockWidth: clamp(isFiniteNumber(source.dockWidth) ? source.dockWidth : DEFAULT_SETTINGS.dockWidth, 360, 2000),
    drawerHeight: clamp(
      isFiniteNumber(source.drawerHeight) ? source.drawerHeight : DEFAULT_SETTINGS.drawerHeight,
      140,
      1200
    ),
    floating: sanitizeFloating(source.floating, viewport),
    diffStyle: DIFF_STYLES.includes(source.diffStyle) ? source.diffStyle : DEFAULT_SETTINGS.diffStyle,
    fontSize: Math.round(
      clamp(isFiniteNumber(source.fontSize) ? source.fontSize : DEFAULT_SETTINGS.fontSize, FONT_SIZE_MIN, FONT_SIZE_MAX)
    ),
    wordWrap: source.wordWrap === 'on' || source.wordWrap === 'off' ? source.wordWrap : DEFAULT_SETTINGS.wordWrap,
    autoRefresh: typeof source.autoRefresh === 'boolean' ? source.autoRefresh : DEFAULT_SETTINGS.autoRefresh,
    sidebarVisible:
      typeof source.sidebarVisible === 'boolean' ? source.sidebarVisible : DEFAULT_SETTINGS.sidebarVisible,
    sidebarWidth: clamp(
      isFiniteNumber(source.sidebarWidth) ? source.sidebarWidth : DEFAULT_SETTINGS.sidebarWidth,
      160,
      480
    ),
    bottomPanelVisible:
      typeof source.bottomPanelVisible === 'boolean' ? source.bottomPanelVisible : DEFAULT_SETTINGS.bottomPanelVisible,
    bottomPanelHeight: clamp(
      isFiniteNumber(source.bottomPanelHeight) ? source.bottomPanelHeight : DEFAULT_SETTINGS.bottomPanelHeight,
      120,
      800
    )
  }
}

export function defaultSettings(viewport = DEFAULT_VIEWPORT) {
  return sanitizeSettings(undefined, viewport)
}

export function readSettings(storage, viewport = DEFAULT_VIEWPORT) {
  if (storage === null || storage === undefined || typeof storage.getItem !== 'function') {
    return defaultSettings(viewport)
  }
  let raw
  try {
    raw = storage.getItem(SETTINGS_KEY)
  } catch {
    return defaultSettings(viewport)
  }
  if (typeof raw !== 'string' || raw.length === 0) return defaultSettings(viewport)
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return defaultSettings(viewport)
  }
  return sanitizeSettings(parsed, viewport)
}

export function writeSettings(storage, settings) {
  if (storage === null || storage === undefined || typeof storage.setItem !== 'function') return false
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}

export function resetGeometry(settings, viewport = DEFAULT_VIEWPORT) {
  return sanitizeSettings(
    {
      ...settings,
      dockWidth: DEFAULT_SETTINGS.dockWidth,
      drawerHeight: DEFAULT_SETTINGS.drawerHeight,
      floating: { ...defaultFloatingGeometry(viewport), minimized: false, custom: false },
      sidebarWidth: DEFAULT_SETTINGS.sidebarWidth,
      bottomPanelHeight: DEFAULT_SETTINGS.bottomPanelHeight
    },
    viewport
  )
}

/**
 * Create the browser-local settings store used by the workbench.
 * Geometry edits may be applied in memory without persisting on every pointer
 * move by passing { persist: false }; the final move persists.
 */
export function createSettingsStore({ storage, getViewport = () => DEFAULT_VIEWPORT } = {}) {
  const readViewport = () => normalizeViewport(getViewport())
  let current = readSettings(storage, readViewport())
  const listeners = new Set()

  const emit = () => {
    for (const listener of listeners) listener()
  }

  return {
    getSnapshot: () => current,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    update(patch, { persist = true } = {}) {
      const next = sanitizeSettings({ ...current, ...patch }, readViewport())
      const changed = JSON.stringify(next) !== JSON.stringify(current)
      current = next
      if (changed) emit()
      const saved = persist ? writeSettings(storage, current) : true
      return { settings: current, changed, saved }
    },
    reset({ persist = true } = {}) {
      current = defaultSettings(readViewport())
      emit()
      return { settings: current, saved: persist ? writeSettings(storage, current) : true }
    },
    reload() {
      current = readSettings(storage, readViewport())
      emit()
      return current
    }
  }
}
