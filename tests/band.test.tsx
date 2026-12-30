// nnick 2026-12-30 render test: the band draws totals, version and the hidden description line on every surface
import { expect, test } from 'claude-code/testing'

const LINE =
  JSON.stringify({ type: 'assistant', message: { id: 'm1', usage: { input_tokens: 5, cache_creation_input_tokens: 2000, cache_read_input_tokens: 30000, output_tokens: 400 } } }) + '\n'

test('the band shows totals, version and the descriptions', async ($, on) => {
  on('command.register', () => ({ value: { command: 'tokens' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.info', () => ({ value: { transcriptPath: '/t.jsonl' } }))
  on('fs.stat', () => ({ value: { kind: 'file', size: LINE.length, mtimeMs: 0, isLink: false } }))
  on('fs.read', (_, e) => ({ value: String(e.path).endsWith('plugin.json') ? '{"version":"9.9.9"}' : LINE }))
  on('clock.every', () => ({ value: {} }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { tokens: 1, window: 100, percent: 7 }, rateLimits: [], cost: { usd: 1.5 } } }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ plugin: 'session-tokens', component: 'AbovePrompt', props: { hasSurvey: false }, surface })
    expect((await ui.find({ type: 'Text', text: /^Tokens 32k/ }))?.text).toContain('ctx 7%')
    expect((await ui.find({ type: 'Text', text: /v9\.9\.9/ }))?.text).toContain('v9.9.9')
    expect((await ui.find({ type: 'Text', text: /cache read = / }))?.text).toContain('/tokens help')
    await ui.unmount()
  }
})
