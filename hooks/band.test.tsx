import { expect, test } from 'claude-code/testing'

test('les ronds et les % s’affichent sur chaque surface', async ($, on) => {
  on('state.get', () => ({
    value: {
      value: { tokens: 84000, window: 200000, percent: 42, usd: 0.1,
        limits: [{ kind: 'five_hour', percentUsed: 23 }, { kind: 'seven_day', percentUsed: 71 }] },
      version: 1,
    },
  }))
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ plugin: 'bande-conso', component: 'AbovePrompt', surface, props: { hasSurvey: false } as never })
    const t = await ui.find({ type: 'Text', text: /Semaine/ })
    expect(t?.text).toBe('71% Semaine')
    expect((await ui.find({ type: 'Text', text: /Contexte/ }))?.text).toBe('42% Contexte (84k/200k)')
    if (surface !== 'terminal') expect(await ui.find({ type: 'Svg' })).toBeTruthy()
    await ui.unmount()
  }
})

test('le contexte se compte par rapport au seuil de compactage', async ($, on) => {
  on('state.get', () => ({
    value: {
      value: { tokens: 258600, window: 1000000, percent: 26, threshold: 400000, usd: 0.1,
        limits: [{ kind: 'five_hour', percentUsed: 94 }] },
      version: 1,
    },
  }))
  const ui = await $.ui.mount({ plugin: 'bande-conso', component: 'AbovePrompt', surface: 'desktop', props: { hasSurvey: false } as never })
  expect((await ui.find({ type: 'Text', text: /Contexte/ }))?.text).toBe('65% Contexte (259k/400k avant compactage)')
  expect((await ui.find({ type: 'Text', text: /5 h/ }))?.text).toBe('94% 5 h')
  await ui.unmount()
})
