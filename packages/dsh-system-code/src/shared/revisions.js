import { createHash } from 'node:crypto'

/** Content revision used by save/replace conflict checks. */
export function revisionOf(value) {
  return createHash('sha256').update(value).digest('hex')
}
