const RELATIVE_TIME =
  typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function'
    ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
    : null

export function absoluteDate(iso) {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return ''
  try {
    return date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return date.toISOString()
  }
}

export function relativeDate(iso) {
  const date = new Date(iso)
  const time = date.getTime()
  if (!Number.isFinite(time)) return ''
  const diffSeconds = Math.round((time - Date.now()) / 1000)
  if (RELATIVE_TIME === null) return absoluteDate(iso)
  const abs = Math.abs(diffSeconds)
  if (abs < 60) return RELATIVE_TIME.format(diffSeconds, 'second')
  if (abs < 3600) return RELATIVE_TIME.format(Math.round(diffSeconds / 60), 'minute')
  if (abs < 86400) return RELATIVE_TIME.format(Math.round(diffSeconds / 3600), 'hour')
  if (abs < 86400 * 30) return RELATIVE_TIME.format(Math.round(diffSeconds / 86400), 'day')
  if (abs < 86400 * 365) {
    return RELATIVE_TIME.format(Math.round(diffSeconds / (86400 * 30)), 'month')
  }
  return RELATIVE_TIME.format(Math.round(diffSeconds / (86400 * 365)), 'year')
}
