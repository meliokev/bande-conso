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
    expect((await ui.find({ type: 'Text', text: /^Semaine$/ }))?.text).toBe('Semaine')
    expect((await ui.find({ type: 'Text', text: /^71/ }))?.text).toBe('71\u202f%')
    expect((await ui.find({ type: 'Text', text: /^Contexte$/ }))?.text).toBe('Contexte')
    expect((await ui.find({ type: 'Text', text: /^42/ }))?.text).toBe('42\u202f%')
    expect((await ui.find({ type: 'Text', text: /84k/ }))?.text).toBe('84k / 200k')
    if (surface !== 'terminal') expect(await ui.find({ type: 'Svg' })).toBeTruthy()
    await ui.unmount()
  }
})
