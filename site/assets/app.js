/* DSH Toolkit site: dependency-free theme toggle and copy buttons. */
;(() => {
  const root = document.documentElement
  const toggle = document.getElementById('theme-toggle')
  const stored = (() => {
    try {
      return localStorage.getItem('dsh-toolkit-theme')
    } catch {
      return null
    }
  })()

  const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

  function effectiveTheme() {
    const explicit = root.getAttribute('data-theme')
    if (explicit === 'light' || explicit === 'dark') return explicit
    return systemDark.matches ? 'dark' : 'light'
  }

  function applyStoredTheme() {
    if (stored === 'light' || stored === 'dark') root.setAttribute('data-theme', stored)
    else root.removeAttribute('data-theme')
    if (toggle !== null) {
      const next = effectiveTheme() === 'dark' ? 'light' : 'dark'
      toggle.setAttribute('aria-label', 'Switch to ' + next + ' colour scheme')
      toggle.title = 'Switch to ' + next + ' colour scheme'
    }
  }

  if (toggle !== null) {
    toggle.addEventListener('click', () => {
      const next = effectiveTheme() === 'dark' ? 'light' : 'dark'
      root.setAttribute('data-theme', next)
      try {
        localStorage.setItem('dsh-toolkit-theme', next)
      } catch {
        /* storage disabled: the choice still applies to this page */
      }
      applyStoredTheme()
    })
  }

  systemDark.addEventListener('change', applyStoredTheme)
  applyStoredTheme()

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
