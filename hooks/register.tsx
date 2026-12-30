// nnick 2026-12-30 new mod: sums every API response's usage in this session's transcript
// and shows the totals (plus context fill) in a band above the prompt.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Totals } from '../types'

const totalsAtom = atom({ plugin: 'session-tokens', key: 'totals' } as const, null)
const isHidden = atom({ plugin: 'session-tokens', key: 'isHidden' } as const, false)
// nnick 2026-12-30 whether the description line under the band is open
const showDesc = atom({ plugin: 'session-tokens', key: 'showDesc' } as const, false)
// nnick 2026-12-30 mod version from plugin.json
const versionAtom = atom({ plugin: 'session-tokens', key: 'version' } as const, null)
// nnick 2026-12-30 turn timing state
const timingAtom = atom({ plugin: 'session-tokens', key: 'timing' } as const, { startedAt: null, lastMs: null, elapsedMs: null })

type Usage = { i: number; cw: number; cr: number; o: number }

const CHUNK = 4 * 1024 * 1024 // nnick 2026-12-30 $.fs.read refuses more than 4 MiB per call

function fmt(n: number): string {
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 1 : 2)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}k`
  return String(n)
}

// nnick 2026-12-30 module state: reset on reload, then the next refresh rescans the transcript from the start
// nnick 2026-12-30 one entry per API response: the transcript repeats a response's usage on each content block, so key by message id
const byId = new Map<string, Usage>()
let path = ''
let offset = 0
let carry = ''
let isBusy = false

async function refresh($: EngineInterface) {
  if (isBusy) return
  isBusy = true
  try {
    // nnick 2026-12-30 re-read the transcript path each time: /clear starts a new transcript, so the totals start over with it
    const current = (await $.session.info()).transcriptPath
    if (current !== path) {
      path = current
      byId.clear()
      offset = 0
      carry = ''
    }
    if (path === '') return

    const { size } = await $.fs.stat(path)
    if (size < offset) {
      // nnick 2026-12-30 file shrank (/clear or rewrite): start over
      byId.clear()
      offset = 0
      carry = ''
    }

    let isChanged = false
    while (offset < size) {
      const length = Math.min(CHUNK, size - offset)
      const text = await $.fs.read(path, { offset, length })
      offset += length
      const lines = (carry + text).split('\n')
      carry = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.includes('"usage"')) continue
        try {
          const d = JSON.parse(line)
          const m = d?.message
          const u = m?.usage
          if (d?.type !== 'assistant' || !u) continue
          const id: string = m.id ?? d.requestId ?? d.uuid
          byId.set(id, {
            i: u.input_tokens ?? 0,
            cw: u.cache_creation_input_tokens ?? 0,
            cr: u.cache_read_input_tokens ?? 0,
            o: u.output_tokens ?? 0,
          })
          isChanged = true
        } catch {
          // nnick 2026-12-30 skip a line cut at a chunk edge or not JSON
        }
      }
    }

    const live = await $.session.usage()
    const t: Totals = {
      input: 0,
      cacheWrite: 0,
      cacheRead: 0,
      output: 0,
      requests: byId.size,
      contextPercent: live.context.percent ?? null,
      costUsd: live.cost?.usd ?? null,
    }
    for (const u of byId.values()) {
      t.input += u.i
      t.cacheWrite += u.cw
      t.cacheRead += u.cr
      t.output += u.o
    }

    const prev = await read($, totalsAtom)
    if (isChanged || prev === null || prev.contextPercent !== t.contextPercent || prev.costUsd !== t.costUsd) {
      await update($, totalsAtom, () => t)
    }
  } catch {
    // nnick 2026-12-30 transcript not there yet: try again on the next tick
  } finally {
    isBusy = false
  }
}

// nnick 2026-12-30 text of /tokens help: one line per figure in the band
const HELP = [
  'What the token line shows (totals since the first message of this session; /clear starts over; subagents not included):',
  '', // nnick 2026-12-30 empty line so the list below renders as a Markdown list
  // nnick 2026-12-30 the app renders command output as Markdown: *x* was italic, **x** is bold; lines are list items so they don't run together
  '- **Tokens**: all of the below added up',
  '- **in**: new input tokens that were not cached (usually tiny)',
  '- **cache write**: input written to the prompt cache: new context such as your messages, tool results and file reads',
  '- **cache read**: context re-read from the cache on every request; the biggest number, and the cheapest kind',
  '- **out**: tokens Claude wrote: replies, thinking and tool calls',
  '- **requests**: API calls made; one turn can make many (one per tool step)',
  '- **ctx**: how full the context window is right now (not a total)',
  '- **≈$ est.**: list-price estimate of this session\'s cost, not your bill (inside a subscription plan it is not charged in dollars)',
  '- **replying / replied in**: time of the running reply (counts up), or of the last one: from sending your message to the end of the reply', // nnick 2026-12-30 renamed from turn / last turn
  '- **ˣ˙ʸ˙ᶻ**: the mod version, in small letters at the end', // nnick 2026-12-30 version line added
  '',
  'The **?** at the end of the line shows these descriptions in short. `/tokens` hides or shows the line.', // nnick 2026-12-30 hover hint replaced by the ? button; joined with the /tokens line
].join('\n')

// nnick 2026-12-30 the short descriptions shown by the "?" button (hover group removed)
// nnick 2026-12-30 now label/meaning pairs so each label can be drawn bold; "turn" renamed "replied in"
const DESC: [string, string][] = [
  ['Tokens', 'all added up since the session began'],
  ['in', 'new uncached input'],
  ['cache write', 'new context saved (messages, tool results, files)'],
  ['cache read', 'context re-read on every request (cheapest)'],
  ['out', 'what Claude wrote'],
  ['requests', 'API calls'],
  ['ctx', 'how full the context is now'],
  ['≈$ est.', 'list-price estimate, not your bill'],
  ['replied in', 'time from your message to the end of the reply'],
  ['/tokens help', 'more detail'],
]

// nnick 2026-12-30 version in superscript: "0.3.7" -> "⁰˙³˙⁷"
// nnick 2026-12-30 dots now "˙" (small, raised to the digits' height; "·" looked like commas); prefix now a plain "v" ("ᵛ" was drawn low, like "ᵥ")
const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '.': '˙', '-': '⁻' }
function sup(v: string): string {
  return [...v].map(c => SUP[c] ?? c).join('') // nnick 2026-12-30 no "v" prefix
}

// nnick 2026-12-30 turn duration: "42s", "3m 05s", "1h 02m"
function dur(ms: number): string {
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
}

// nnick 2026-12-30 while a turn runs, move its elapsed time on so the band counts up
async function tickTiming($: EngineInterface) {
  const t = await read($, timingAtom)
  if (t.startedAt === null) return
  const elapsedMs = (await $.clock.now()) - t.startedAt
  await update($, timingAtom, v => ({ ...v, elapsedMs }))
}

export const register: Register = on => {

  on('session.start', async ($, e, next) => {
    const r = await next(e)
    // nnick 2026-12-30 description mentions /tokens help
    await $.command.register({ name: 'tokens', description: 'Show or hide the session token band; /tokens help explains it' })
    // nnick 2026-12-30 read the mod's own version for the band
    try {
      const { version } = JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`))
      await update($, versionAtom, () => (typeof version === 'string' ? version : null))
    } catch {
      // nnick 2026-12-30 no version shown if plugin.json can't be read
    }
    await refresh($)
    // nnick 2026-12-30 live updates during long turns; only new transcript bytes are read
    $.clock.every(5000, () => void refresh($))
    // nnick 2026-12-30 running-turn timer, once a second
    $.clock.every(1000, () => void tickTiming($))
    return r
  })

  // nnick 2026-12-30 a turn starts when a prompt is sent
  on('prompt.submit', async ($, e, next) => {
    const startedAt = await $.clock.now()
    await update($, timingAtom, v => ({ ...v, startedAt, elapsedMs: 0 }))
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    // nnick 2026-12-30 the turn ended (answered, stopped or failed): keep its duration as the last one
    const now = await $.clock.now()
    await update($, timingAtom, v => ({
      startedAt: null,
      elapsedMs: null,
      lastMs: v.startedAt === null ? v.lastMs : now - v.startedAt,
    }))
    await refresh($)
    return r
  })

  on('command.run', { command: 'tokens' }, async ($, e) => {
    // nnick 2026-12-30 /tokens help explains each figure; plain /tokens still toggles the band
    if (e.args.trim().toLowerCase() === 'help') {
      // nnick 2026-12-30 /tokens help also opens the ? descriptions under the line (and shows the line if it was hidden)
      await update($, showDesc, () => true)
      await update($, isHidden, () => false)
      return { text: HELP }
    }
    await update($, isHidden, h => !h)
    return { text: (await read($, isHidden)) ? 'Token band hidden. /tokens shows it again.' : 'Token band shown.' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const t = await read($, totalsAtom)
    if (e.props.hasSurvey || t === null || (await read($, isHidden))) return next(e)

    // nnick 2026-12-30 Button added for the "?" toggle
    const { Box, Button, Text } = $.ui.resolve(e)
    const total = t.input + t.cacheWrite + t.cacheRead + t.output
    // nnick 2026-12-30 bold labels, used only in the description line
    const b = (label: string) => <Text bold>{label}</Text>
    const ctx = t.contextPercent === null ? '' : ` · ctx ${t.contextPercent}%`
    const cost = t.costUsd === null ? '' : ` · ≈$${t.costUsd.toFixed(2)} est.`
    // nnick 2026-12-30 running turn counts up; otherwise the last turn's time
    // nnick 2026-12-30 renamed "turn"/"last turn" to "replying"/"replied in"
    const tm = await read($, timingAtom)
    const time =
      tm.elapsedMs !== null ? ` · replying ${dur(tm.elapsedMs)}…` : tm.lastMs !== null ? ` · replied in ${dur(tm.lastMs)}` : ''

    // nnick 2026-12-30 mod version, drawn small at the end of the line
    const version = await read($, versionAtom)

    // nnick 2026-12-30 hover reveal showed nothing in the desktop band: a "?" button now toggles the description line instead
    const isDesc = await read($, showDesc)

    return (
      <Box flexDirection="column">
        <Box flexDirection="row">
          {/* nnick 2026-12-30 main line plain again (bold only in the descriptions) */}
          <Text dimColor>
            Tokens {fmt(total)} · in {fmt(t.input)} · cache write {fmt(t.cacheWrite)} · cache read {fmt(t.cacheRead)} · out {fmt(t.output)} · {t.requests} requests{ctx}{cost}{time}
          </Text>
          {/* nnick 2026-12-30 size="caption" is ignored in the band: superscript characters make the version small everywhere */}
          {version === null ? null : (
            <Text dimColor>
              {'  '}{sup(version)}{' '}
            </Text>
          )}
          {/* nnick 2026-12-30 ? / hide drawn bold: the label is now a bold Text child */}
          <Button key="desc" plain dimColor onPress={() => update($, showDesc, v => !v)}>
            <Text bold>{isDesc ? 'hide' : '?'}</Text>
          </Button>
        </Box>
        {/* nnick 2026-12-30 one empty line before the descriptions; each label bold */}
        {isDesc ? (
          <Box marginTop={1}>
            <Text dimColor italic>
              {DESC.flatMap(([label, meaning], i) => [i === 0 ? '' : ' · ', b(label), ` = ${meaning}`])}
            </Text>
          </Box>
        ) : null}
      </Box>
    )
  })
}
