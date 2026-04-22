import '@testing-library/jest-dom'

// Required for React 18 act() to work correctly in jsdom test environment
;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true

// jsdom does not implement window.matchMedia — provide a stub
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
})

// Polyfill localStorage for vitest/bun environments where it may not be a proper object
if (typeof globalThis.localStorage === 'undefined' || typeof (globalThis.localStorage as any)?.getItem !== 'function') {
  const _store: Record<string, string> = {}
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: {
      getItem: (k: string) => (k in _store ? _store[k] : null),
      setItem: (k: string, v: string) => { _store[k] = String(v) },
      removeItem: (k: string) => { delete _store[k] },
      clear: () => { for (const k in _store) delete _store[k] },
      get length() { return Object.keys(_store).length },
      key: (i: number) => Object.keys(_store)[i] ?? null,
    },
  })
}
