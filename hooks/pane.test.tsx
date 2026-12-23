import { expect, test } from 'claude-code/testing'

test('le panneau Conso affiche les % sur chaque surface', async ($, on) => {
  on('state.get', (_, e) => (e as { key?: string }).key === 'detail' ? ({
    value: { value: { utilises: 100000, max: 1000000, pourcent: 10,
      lignes: [{ id: 'm', nom: 'Messages', tokens: 80000, couleur: 'blue', genre: 'used' }] }, version: 1 },
  }) : ({
    value: {
      value: { tokens: 84000, window: 200000, percent: 42, usd: 0.1,
        limits: [{ kind: 'five_hour', percentUsed: 23 }, { kind: 'seven_day', percentUsed: 71 }] },
      version: 1,
    },
  }))
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ plugin: 'bande-conso', component: 'Pane', requestId: 'conso', surface,
      props: { title: 'Conso', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} } })
    expect((await ui.find({ type: 'Text', text: /Semaine/ }))?.text).toBe('71% Semaine')
    expect((await ui.find({ type: 'Text', text: /utilisé/ }))?.text).toBe('10 % utilisé')
    expect((await ui.find({ type: 'Text', text: /Messages/ }))?.text).toBe('Messages')
    await ui.unmount()
  }
})
