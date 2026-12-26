import { t } from './strings.js'

export function formatByteSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024) return t('byteSizeBytes', { bytes: Math.round(bytes) })
  if (bytes < 1024 * 1024) {
    return t('byteSizeKilobytes', { value: (bytes / 1024).toFixed(1) })
  }
  return t('byteSizeMegabytes', { value: (bytes / (1024 * 1024)).toFixed(1) })
}
