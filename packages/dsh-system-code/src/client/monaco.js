import { STREAM_PREFIX } from '../shared/protocol.js'
import { STRINGS } from './strings.js'

export const MONACO_FONT_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'

let monacoPromise = null

function isDarkTheme() {
  return typeof document !== 'undefined' && document.body.hasAttribute('data-ds-dark-theme')
}

export function monacoThemeName() {
  return isDarkTheme() ? 'vs-dark' : 'vs'
}

export function syncMonacoTheme(monaco) {
  if (monaco !== undefined && monaco !== null) {
    monaco.editor.setTheme(monacoThemeName())
  }
}

/** Apply the built-in Monaco theme and follow DSH body theme changes. */
export function watchMonacoTheme(monaco) {
  if (typeof document === 'undefined' || monaco === undefined || monaco === null) {
    return () => {}
  }
  syncMonacoTheme(monaco)
  const observer = new MutationObserver(() => syncMonacoTheme(monaco))
  observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
  return () => observer.disconnect()
}

/** Load the local Monaco AMD assets and workers. No CDN is used. */
function configureLanguageServices(monaco) {
  const typescript = monaco.languages?.typescript
  if (typescript !== undefined && typescript !== null) {
    const compilerOptions = {
      target: typescript.ScriptTarget.ES2020,
      module: typescript.ModuleKind.ESNext,
      moduleResolution: typescript.ModuleResolutionKind.NodeJs,
      jsx: typescript.JsxEmit.React,
      allowJs: true,
      checkJs: false,
      allowNonTsExtensions: true,
      allowSyntheticDefaultImports: true,
      esModuleInterop: true,
      resolveJsonModule: true,
      skipLibCheck: true
    }
    typescript.typescriptDefaults.setCompilerOptions(compilerOptions)
    typescript.javascriptDefaults.setCompilerOptions({ ...compilerOptions })
    typescript.typescriptDefaults.setDiagnosticsOptions({
      noSyntaxValidation: false,
      noSemanticValidation: false,
      onlyVisible: false
    })
    typescript.javascriptDefaults.setDiagnosticsOptions({
      noSyntaxValidation: false,
      noSemanticValidation: false,
      onlyVisible: false
    })
    typescript.typescriptDefaults.setEagerModelSync(true)
    typescript.javascriptDefaults.setEagerModelSync(true)
  }
  const json = monaco.languages?.json
  if (json !== undefined && json !== null) {
    json.jsonDefaults.setDiagnosticsOptions({ validate: true, allowComments: false, schemas: [] })
  }
}

export function loadMonaco() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error(STRINGS.editorLoadError))
  }
  if (window.monaco !== undefined && typeof window.monaco.editor?.create === 'function') {
    return Promise.resolve(window.monaco)
  }
  if (monacoPromise !== null) return monacoPromise
  monacoPromise = new Promise((resolve, reject) => {
    const base = STREAM_PREFIX + '/monaco'
    const finish = (value) => resolve(value)
    const fail = () => {
      monacoPromise = null
      reject(new Error(STRINGS.editorLoadError))
    }
    const script = document.createElement('script')
    script.src = base + '/vs/loader.js'
    script.async = true
    script.dataset.dshCodeMonaco = 'true'
    script.onload = () => {
      try {
        if (typeof window.require?.config !== 'function') {
          fail()
          return
        }
        window.require.config({
          paths: { vs: base + '/vs' },
          'vs/nls': { availableLanguages: { '*': 'en' } }
        })
        window.MonacoEnvironment = {
          ...(window.MonacoEnvironment ?? {}),
          baseUrl: base + '/',
          getWorkerUrl: () => base + '/vs/base/worker/workerMain.js'
        }
        window.require(
          ['vs/editor/editor.main'],
          () => {
            if (window.monaco === undefined) fail()
            else {
              configureLanguageServices(window.monaco)
              finish(window.monaco)
            }
          },
          fail
        )
      } catch {
        fail()
      }
    }
    script.onerror = fail
    document.head.appendChild(script)
  })
  return monacoPromise
}
