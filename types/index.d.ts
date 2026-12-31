// nnick 2026-12-30 new mod: per-session token totals shown above the prompt
export type Totals = {
  input: number
  cacheWrite: number
  cacheRead: number
  output: number
  requests: number
  contextPercent: number | null
  costUsd: number | null
  // nnick 2026-12-31 total reply time and replies, from transcript timestamps
  replyMs: number
  replies: number
}

// nnick 2026-12-30 turn timing: when the running turn started, how long the last one took, how long the running one has taken so far
export type Timing = {
  startedAt: number | null
  lastMs: number | null
  elapsedMs: number | null
}

declare module 'claude-code' {
  interface PluginState {
    // nnick 2026-12-30 timing added; version added; showDesc added
    'session-tokens': { totals: Totals | null; isHidden: boolean; timing: Timing; version: string | null; showDesc: boolean }
  }
}
