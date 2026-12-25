/**
 * DSH defaults and application OSC colors for one xterm screen.
 * Adapted from the built-in @deepseek-ai/dsh-client-ui-sidebar-terminal terminal theme.
 * MIT licensed DeepSeek Harness code.
 */
const ansiKeys = [
  'black',
  'red',
  'green',
  'yellow',
  'blue',
  'magenta',
  'cyan',
  'white',
  'brightBlack',
  'brightRed',
  'brightGreen',
  'brightYellow',
  'brightBlue',
  'brightMagenta',
  'brightCyan',
  'brightWhite'
]
const specialKeys = ['foreground', 'background', 'cursor']

export class TerminalTheme {
  /** @param {import('@xterm/xterm').Terminal} terminal */
  constructor(terminal) {
    this.terminal = terminal
    this.defaults = {}
    this.indexed = new Map()
    this.special = new Map()
    const observe = (code, change) =>
      terminal.parser.registerOscHandler(code, (data) => {
        change(data)
        return false
      })
    this.subscriptions = [
      observe(4, (data) => {
        const parts = data.split(';')
        for (let i = 0; i + 1 < parts.length; i += 2) {
          const index = colorIndex(parts[i])
          const color = oscColor(parts[i + 1])
          if (index !== undefined && color !== undefined) this.indexed.set(index, color)
        }
      }),
      observe(104, (data) => {
        if (data === '') this.indexed.clear()
        else
          for (const part of data.split(';')) {
            const index = colorIndex(part)
            if (index !== undefined) this.indexed.delete(index)
          }
        this.apply()
      }),
      ...specialKeys.flatMap((key, offset) => [
        observe(10 + offset, (data) => {
          for (const [i, part] of data.split(';').entries()) {
            const target = specialKeys[offset + i]
            const color = oscColor(part)
            if (target !== undefined && color !== undefined) this.special.set(target, color)
          }
        }),
        observe(110 + offset, () => {
          this.special.delete(key)
          this.apply()
        })
      ])
    ]
  }

  /** Apply changed DSH colors without replacing application-defined palette entries. */
  update(background, foreground) {
    if (this.defaults.background === background && this.defaults.foreground === foreground) return
    this.defaults = {
      background,
      foreground,
      cursor: foreground,
      cursorAccent: background,
      selectionBackground: foreground,
      selectionForeground: background,
      selectionInactiveBackground: foreground
    }
    this.apply()
  }

  dispose() {
    for (const subscription of this.subscriptions) subscription.dispose()
  }

  apply() {
    const theme = { ...this.defaults, ...Object.fromEntries(this.special) }
    for (const [index, color] of this.indexed) {
      if (index < ansiKeys.length) theme[ansiKeys[index]] = color
      else (theme.extendedAnsi ??= [])[index - ansiKeys.length] = color
    }
    this.terminal.options.theme = theme
  }
}

function colorIndex(value) {
  return /^\d+$/u.test(value) && Number(value) < 256 ? Number(value) : undefined
}

function oscColor(value) {
  const rgb = /^rgb:([\da-f]{1,4})\/([\da-f]{1,4})\/([\da-f]{1,4})$/iu.exec(value)
  let channels
  if (rgb !== null) {
    channels = rgb.slice(1)
    if (!channels.every((channel) => channel.length === channels[0].length)) return
  } else {
    if (!/^#(?:[\da-f]{3}){1,4}$/iu.test(value)) return
    const width = (value.length - 1) / 3
    channels = [value.slice(1, width + 1), value.slice(width + 1, 2 * width + 1), value.slice(2 * width + 1)]
  }
  return (
    '#' +
    channels
      .map((channel) => {
        const n =
          rgb === null
            ? Number.parseInt(channel.padEnd(2, '0').slice(0, 2), 16)
            : Math.round((Number.parseInt(channel, 16) * 255) / (16 ** channel.length - 1))
        return n.toString(16).padStart(2, '0')
      })
      .join('')
  )
}
