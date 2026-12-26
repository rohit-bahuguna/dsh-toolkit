/**
 * Track one pointer gesture on the window. The returned disposer removes all
 * listeners; components keep it in a ref so unmounting mid-drag cleans up.
 */
export function beginPointerDrag(event, { onMove, onEnd }) {
  if (typeof window === 'undefined') return () => {}
  const pointerId = event.pointerId
  let finished = false
  const cleanup = () => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', cancel)
  }
  const move = (next) => {
    if (finished) return
    if (pointerId !== undefined && next.pointerId !== undefined && next.pointerId !== pointerId) return
    onMove(next)
  }
  const up = (next) => {
    if (finished) return
    if (pointerId !== undefined && next.pointerId !== undefined && next.pointerId !== pointerId) return
    finished = true
    cleanup()
    onEnd(next)
  }
  const cancel = (next) => {
    if (finished) return
    finished = true
    cleanup()
    onEnd(next)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', cancel)
  return cleanup
}
