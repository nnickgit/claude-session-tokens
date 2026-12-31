// nnick 2026-12-30 render test: the band draws totals, version and the hidden description line on every surface
import { expect, test } from 'claude-code/testing'

// nnick 2026-12-31 a prompt and its reply 90 s apart, for the reply-time total
const LINE =
  JSON.stringify({ type: 'user', promptId: 'p1', timestamp: '2026-12-31T10:00:00.000Z', message: { role: 'user', content: 'hi' } }) + '\n' +
  JSON.stringify({ type: 'assistant', timestamp: '2026-12-31T10:01:30.000Z', message: { id: 'm1', usage: { input_tokens: 5, cache_creation_input_tokens: 2000, cache_read_input_tokens: 30000, output_tokens: 400 } } }) + '\n'

// nnick 2026-12-30 full AbovePrompt props for the type check
const BAND_PROPS = { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 200, scroll: { offset: 0, bodyRows: 10 }, view: {} } as const

test('the band shows totals, version and the descriptions', async ($, on) => {
  on('command.register', () => ({ value: { command: 'tokens' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.info', () => ({ value: { transcriptPath: '/t.jsonl' } }))
  on('fs.stat', () => ({ value: { kind: 'file', size: LINE.length, mtimeMs: 0, isLink: false } }))
  on('fs.read', (_, e) => ({ value: String(e.path).endsWith('plugin.json') ? '{"version":"9.9.9"}' : LINE }))
  on('clock.every', () => ({ value: undefined })) // nnick 2026-12-30 typed as void
  on('session.usage', () => ({ value: { startedAt: 0, context: { tokens: 1, window: 100, percent: 7 }, rateLimits: [], cost: { usd: 1.5 } } }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ plugin: 'session-tokens', component: 'AbovePrompt', props: BAND_PROPS, surface })
    expect((await ui.find({ type: 'Text', text: /^Tokens 32k/ }))?.text).toContain('ctx 7%')
    expect((await ui.find({ type: 'Text', text: /^Tokens 32k/ }))?.text).toContain('1m 30s over 1 reply') // nnick 2026-12-31 reply-time total
    expect((await ui.find({ type: 'Text', text: /⁹˙⁹˙⁹/ }))?.text).toContain('⁹˙⁹˙⁹') // nnick 2026-12-30 version now superscript with raised dots
    // nnick 2026-12-30 descriptions start closed; "?" opens them, "hide" closes them again
    expect(await ui.find({ type: 'Text', text: /cache read = / })).toBeUndefined()
    await ui.press({ key: 'desc' })
    expect((await ui.find({ type: 'Text', text: /cache read = / }))?.text).toContain('/tokens help')
    await ui.press({ key: 'desc' })
    expect(await ui.find({ type: 'Text', text: /cache read = / })).toBeUndefined()
    await ui.unmount()
  }

  // nnick 2026-12-30 /tokens help prints the list and opens the descriptions under the line
  const r = await $.command.run({ command: 'tokens', args: 'help', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } })
  expect(r?.text).toContain('**cache read**')
  const ui = await $.ui.mount({ plugin: 'session-tokens', component: 'AbovePrompt', props: BAND_PROPS, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /cache read = / }))?.text).toContain('/tokens help')
  await ui.unmount()
})
