import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_SETTINGS,
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  avoidComposerRect,
  createSettingsStore,
  defaultFloatingGeometry,
  defaultSettings,
  fitFloatingGeometry,
  floatingBounds,
  readSettings,
  resetGeometry,
  sanitizeSettings,
  writeSettings
} from '../src/client/settings.js'
import { SETTINGS_KEY, VERSION } from '../src/shared/protocol.js'

function memoryStorage(initial) {
  const values = new Map(initial === undefined ? [] : [[SETTINGS_KEY, initial]])
  return {
    values,
    getItem(key) {
      return values.has(key) ? values.get(key) : null
    },
    setItem(key, value) {
      values.set(key, String(value))
    }
  }
}

test('defaults use placement A, the documented editor options and the v1 version', () => {
  const settings = defaultSettings()
  assert.equal(settings.placement, 'dock')
  assert.equal(settings.diffStyle, 'auto')
  assert.equal(settings.fontSize, 13)
  assert.equal(settings.wordWrap, 'off')
  assert.equal(settings.autoRefresh, true)
  assert.equal(settings.sidebarVisible, true)
  for (const key of [
    'placement',
    'dockWidth',
    'drawerHeight',
    'floating',
    'diffStyle',
    'fontSize',
    'wordWrap',
    'autoRefresh',
    'sidebarVisible'
  ]) {
    assert.ok(key in settings, key + ' is missing')
  }
  assert.deepEqual(
    {
      x: settings.floating.x,
      y: settings.floating.y,
      width: settings.floating.width,
      height: settings.floating.height,
      minimized: settings.floating.minimized
    },
    { x: 504, y: 64, width: 760, height: 540, minimized: false }
  )
  const packageJson = JSON.parse(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8')
  )
  assert.equal(VERSION, packageJson.version)
  assert.equal(SETTINGS_KEY, 'dsh-code:settings:v1')
})

test('invalid stored settings fall back field by field', () => {
  const settings = sanitizeSettings({
    placement: 'sidebar',
    dockWidth: 'wide',
    drawerHeight: -10,
    floating: { x: 'left', y: null, width: 0, height: -4, minimized: 'yes', custom: true },
    diffStyle: 'three-way',
    fontSize: 99,
    wordWrap: 'maybe',
    autoRefresh: 'yes',
    sidebarVisible: 0,
    bottomPanelVisible: 'yes',
    sidebarWidth: 9999,
    unrelated: true
  })
  assert.equal(settings.placement, 'dock')
  assert.equal(settings.dockWidth, DEFAULT_SETTINGS.dockWidth)
  assert.equal(settings.drawerHeight, 140)
  assert.equal(settings.diffStyle, 'auto')
  assert.equal(settings.fontSize, FONT_SIZE_MAX)
  assert.equal(settings.wordWrap, 'off')
  assert.equal(settings.autoRefresh, true)
  assert.equal(settings.sidebarVisible, true)
  assert.equal(settings.bottomPanelVisible, false)
  assert.equal(settings.sidebarWidth, 480)
  assert.equal(settings.floating.minimized, false)
  assert.equal('unrelated' in settings, false)
})

test('font size is clamped to the documented range', () => {
  assert.equal(sanitizeSettings({ fontSize: 2 }).fontSize, FONT_SIZE_MIN)
  assert.equal(sanitizeSettings({ fontSize: 100 }).fontSize, FONT_SIZE_MAX)
  assert.equal(sanitizeSettings({ fontSize: 13.7 }).fontSize, 14)
})

test('readSettings handles missing, corrupt and wrong-shaped storage', () => {
  assert.deepEqual(readSettings(memoryStorage()), defaultSettings())
  assert.deepEqual(readSettings(memoryStorage('{broken')), defaultSettings())
  assert.deepEqual(readSettings(memoryStorage('[]')), defaultSettings())
  assert.deepEqual(readSettings(memoryStorage('null')), defaultSettings())
  const storage = {
    getItem() {
      throw new Error('private mode')
    }
  }
  assert.deepEqual(readSettings(storage), defaultSettings())
})

test('readSettings keeps valid values and writes them back losslessly', () => {
  const storage = memoryStorage()
  const input = {
    ...defaultSettings(),
    placement: 'floating',
    diffStyle: 'split',
    fontSize: 16,
    wordWrap: 'on',
    autoRefresh: false,
    sidebarVisible: false,
    drawerHeight: 420,
    sidebarWidth: 260
  }
  assert.equal(writeSettings(storage, input), true)
  const read = readSettings(storage)
  assert.equal(read.placement, 'floating')
  assert.equal(read.diffStyle, 'split')
  assert.equal(read.fontSize, 16)
  assert.equal(read.wordWrap, 'on')
  assert.equal(read.autoRefresh, false)
  assert.equal(read.sidebarVisible, false)
  assert.equal(read.drawerHeight, 420)
  assert.equal(read.sidebarWidth, 260)
  const failing = {
    setItem() {
      throw new Error('quota')
    }
  }
  assert.equal(writeSettings(failing, input), false)
})

test('floating geometry defaults to the right side and leaves the composer area free', () => {
  const wide = defaultFloatingGeometry({ width: 1440, height: 900 })
  assert.deepEqual(wide, { x: 664, y: 64, width: 760, height: 640 })
  const compact = defaultFloatingGeometry({ width: 1280, height: 800 })
  assert.deepEqual(compact, { x: 504, y: 64, width: 760, height: 540 })
  const phone = defaultFloatingGeometry({ width: 375, height: 812 })
  assert.ok(phone.x >= 0 && phone.y >= 0)
  assert.ok(phone.x + phone.width <= 375)
  assert.ok(phone.y + phone.height <= 812)
  assert.ok(phone.height < 812 - 200)
})

test('floating geometry is fitted inside the viewport', () => {
  const bounds = floatingBounds({ width: 800, height: 600 })
  const fitted = fitFloatingGeometry({ x: -50, y: 10000, width: 5000, height: 5000 }, { width: 800, height: 600 })
  assert.equal(fitted.width, bounds.maxWidth)
  assert.equal(fitted.height, bounds.maxHeight)
  assert.equal(fitted.x, 0)
  assert.equal(fitted.y, 600 - bounds.maxHeight)
  assert.ok(fitted.x + fitted.width <= 800)
  assert.ok(fitted.y + fitted.height <= 600)
  const fittedSmall = fitFloatingGeometry({ x: 0, y: 0, width: 10, height: 10 }, { width: 800, height: 600 })
  assert.equal(fittedSmall.width, bounds.minWidth)
  assert.equal(fittedSmall.height, bounds.minHeight)
})

test('default floating geometry shortens above a mid-screen chat composer', () => {
  const viewport = { width: 1440, height: 900 }
  const base = defaultFloatingGeometry(viewport)
  const composer = { x: 623, y: 443, width: 473, height: 114 }
  const adjusted = avoidComposerRect(base, composer, viewport)
  assert.equal(adjusted.x, base.x)
  assert.equal(adjusted.width, base.width)
  assert.equal(adjusted.y, base.y)
  assert.equal(adjusted.height, composer.y - 8 - base.y)
  assert.ok(adjusted.y + adjusted.height <= composer.y)
  assert.equal(avoidComposerRect(base, null, viewport), base)
  const clear = { x: 0, y: 0, width: 100, height: 100 }
  assert.equal(avoidComposerRect(base, clear, viewport), base)
})

test('resetGeometry resets only panel geometry', () => {
  const input = sanitizeSettings({
    placement: 'drawer',
    diffStyle: 'inline',
    fontSize: 18,
    drawerHeight: 520,
    dockWidth: 900,
    floating: { x: 10, y: 20, width: 400, height: 300, minimized: true, custom: true },
    sidebarWidth: 320,
    bottomPanelHeight: 450
  })
  const reset = resetGeometry(input, { width: 1280, height: 800 })
  assert.equal(reset.placement, 'drawer')
  assert.equal(reset.diffStyle, 'inline')
  assert.equal(reset.fontSize, 18)
  assert.equal(reset.dockWidth, DEFAULT_SETTINGS.dockWidth)
  assert.equal(reset.drawerHeight, DEFAULT_SETTINGS.drawerHeight)
  assert.equal(reset.sidebarWidth, DEFAULT_SETTINGS.sidebarWidth)
  assert.equal(reset.bottomPanelHeight, DEFAULT_SETTINGS.bottomPanelHeight)
  assert.deepEqual(
    {
      x: reset.floating.x,
      y: reset.floating.y,
      width: reset.floating.width,
      height: reset.floating.height,
      minimized: reset.floating.minimized,
      custom: reset.floating.custom
    },
    { ...defaultFloatingGeometry({ width: 1280, height: 800 }), minimized: false, custom: false }
  )
})

test('settings store notifies, persists, supports transient geometry and resets defaults', () => {
  const storage = memoryStorage()
  const store = createSettingsStore({
    storage,
    getViewport: () => ({ width: 1440, height: 900 })
  })
  let notifications = 0
  const unsubscribe = store.subscribe(() => {
    notifications += 1
  })
  assert.equal(store.getSnapshot().placement, 'dock')
  const moved = store.update({ placement: 'floating' })
  assert.equal(moved.changed, true)
  assert.equal(moved.saved, true)
  assert.equal(notifications, 1)
  assert.equal(JSON.parse(storage.getItem(SETTINGS_KEY)).placement, 'floating')

  const before = storage.getItem(SETTINGS_KEY)
  const transient = store.update(
    { floating: { ...store.getSnapshot().floating, x: 100, custom: true } },
    { persist: false }
  )
  assert.equal(transient.changed, true)
  assert.equal(store.getSnapshot().floating.x, 100)
  assert.equal(storage.getItem(SETTINGS_KEY), before)
  store.update({ floating: { ...store.getSnapshot().floating, x: 120, custom: true } })
  assert.equal(JSON.parse(storage.getItem(SETTINGS_KEY)).floating.x, 120)

  const reset = store.reset()
  assert.equal(reset.saved, true)
  assert.equal(store.getSnapshot().placement, 'dock')
  assert.equal(store.getSnapshot().floating.custom, false)
  assert.equal(JSON.parse(storage.getItem(SETTINGS_KEY)).placement, 'dock')
  unsubscribe()
})
