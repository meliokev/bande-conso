import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'panneau-contexte',
  component: 'Pane',
  requestId: 'panneau-contexte',
  props: {
    title: 'Activité',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

const cat = (id: string, name: string, tokens: number, kind: string, color = 'promptBorder') => ({
  id, name, tokens, kind, color, isDeferred: kind === 'deferred',
})

const USAGE = {
  startedAt: 0,
  rateLimits: [],
  context: {
    tokens: 99_800,
    window: 1_000_000,
    percent: 10,
    breakdown: {
      categories: [
        cat('messages', 'Messages', 34_100, 'used', 'suggestion'),
        cat('mcp_tools', 'MCP tools', 17_900, 'used', 'error'),
        cat('system_tools', 'System tools', 17_200, 'used', 'success'),
        cat('autocompact_buffer', 'Autocompact buffer', 33_000, 'buffer', 'inactive'),
        cat('free_space', 'Free space', 867_200, 'free', 'inactive'),
        cat('mcp_tools_deferred', 'MCP tools (deferred)', 693_500, 'deferred', 'inactive'),
      ],
      totalTokens: 99_800,
      maxTokens: 1_000_000,
      rawMaxTokens: 1_000_000,
      autocompactSource: 'model-default',
      percentage: 10,
      gridRows: [],
      model: 'test',
      memoryFiles: [],
      mcpTools: new Array(817).fill({ name: 'x', serverName: 's', tokens: 1 }),
      agents: [],
      isAutoCompactEnabled: true,
    },
  },
}

test('la carte Contexte affiche le % et le détail, partout', async ($, on) => {
  on('command.register', () => ({ value: { command: 'contexte' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.usage', () => ({ value: USAGE as never }))
  on('command.run', () => ({ text: '' }))

  await $.command.run({ command: 'contexte', args: '' } as never)

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /utilisé/ }))?.text).toBe('10 % utilisé')
    expect((await ui.find({ type: 'Text', text: /\/ 1M/ }))?.text).toBe('99.8k / 1M')
    expect((await ui.find({ type: 'Text', text: /^3,4 %$/ }))?.text).toBe('3,4 %')
    expect((await ui.find({ type: 'Text', text: /deferred/ }))?.text).toBe('MCP tools (deferred)')
    expect((await ui.find({ type: 'Text', text: /^817$/ }))?.text).toBe('817')
    await ui.unmount()
  }
})

test('avant la première mesure, un message d’attente', async $ => {
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text' }))?.text).toBe('Contexte : mesure en cours…')
  await ui.unmount()
})
