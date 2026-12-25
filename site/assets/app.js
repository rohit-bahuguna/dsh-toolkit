/* DSH Toolkit site: dependency-free theme toggle and copy buttons. */
;(() => {
  const root = document.documentElement
  const toggle = document.getElementById('theme-toggle')
  const THEME_KEY = 'dsh-toolkit-theme'
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

  function effectiveTheme() {
    const explicit = root.getAttribute('data-theme')
    if (explicit === 'light' || explicit === 'dark') return explicit
    return systemDark.matches ? 'dark' : 'light'
  }

  function updateToggleLabel() {
    if (toggle === null) return
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark'
    toggle.setAttribute('aria-label', 'Switch to ' + next + ' colour scheme')
    toggle.title = 'Switch to ' + next + ' colour scheme'
  }

  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') root.setAttribute('data-theme', saved)
  } catch {
    /* storage disabled: keep following the system scheme */
  }

  if (toggle !== null) {
    toggle.addEventListener('click', () => {
      const next = effectiveTheme() === 'dark' ? 'light' : 'dark'
      root.setAttribute('data-theme', next)
      try {
        localStorage.setItem(THEME_KEY, next)
      } catch {
        /* storage disabled: the choice still applies to this page */
      }
      updateToggleLabel()
    })
  }

  systemDark.addEventListener('change', updateToggleLabel)
  updateToggleLabel()

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return
    }
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    try {
      document.execCommand('copy')
    } finally {
      area.remove()
    }
  }

  for (const button of document.querySelectorAll('.copy')) {
    button.addEventListener('click', async () => {
      const block = button.closest('[data-code]')
      if (block === null) return
      const original = button.textContent
      try {
        await copyText(block.getAttribute('data-code') ?? '')
        button.textContent = 'Copied'
      } catch {
        button.textContent = 'Copy failed'
      }
      window.setTimeout(() => {
        button.textContent = original
      }, 1600)
    })
  }
})()
