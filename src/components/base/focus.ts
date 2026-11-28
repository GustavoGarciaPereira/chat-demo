const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/** Visible, focusable descendants in DOM order. */
export const getFocusableElements = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => element.getClientRects().length > 0
  )

/** Focus the first focusable child, falling back to the container itself. */
export const focusFirst = (container: HTMLElement) => {
  const target = getFocusableElements(container)[0] ?? container
  target.focus()
}

/** Keep Tab and Shift+Tab inside the container. */
export const trapTabKey = (event: KeyboardEvent, container: HTMLElement) => {
  if (event.key !== 'Tab') {
    return
  }
  const focusable = getFocusableElements(container)
  if (focusable.length === 0) {
    event.preventDefault()
    container.focus()
    return
  }
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement
  if (event.shiftKey) {
    if (active === first || active === container || !container.contains(active)) {
      event.preventDefault()
      last.focus()
    }
  } else if (active === last || active === container || !container.contains(active)) {
    event.preventDefault()
    first.focus()
  }
}
