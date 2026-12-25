/**
 * Quote one value as a single POSIX shell word.
 *
 * Single quotes protect every character except the single quote itself, which
 * is closed, escaped and reopened. The result is safe to concatenate into a
 * command line without interpolation or glob expansion.
 *
 * @param {string} value
 * @returns {string}
 */
export function shellQuote(value) {
  return "'" + value.replace(/'/g, "'\\''") + "'"
}
