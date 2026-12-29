// nnick 2026-12-30 new mod: per-session token totals shown above the prompt
export type Totals = {
  input: number
  cacheWrite: number
  cacheRead: number
  output: number
  requests: number
  contextPercent: number | null
  costUsd: number | null
}

declare module 'claude-code' {
  interface PluginState {
    'session-tokens': { totals: Totals | null; isHidden: boolean }
  }
}
