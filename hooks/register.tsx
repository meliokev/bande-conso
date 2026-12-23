import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { Conso } from '../types'

const conso = atom({ plugin: 'bande-conso', key: 'conso' } as const, null)

const PANE = 'conso'

const short = (kind: string) =>
  kind === 'five_hour' ? '5 h' : kind === 'seven_day' ? 'Semaine' : 'Limite'

const k = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : `${Math.round(n / 1000)}k`)

const tone = (pct: number) => (pct >= 85 ? 'error' : pct >= 60 ? 'warning' : 'success')

async function refresh($: EngineInterface) {
  const u = await $.session.usage()
  const next: Conso = {
    tokens: u.context.tokens ?? null,
    window: u.context.window,
    percent: u.context.percent ?? null,
    limits: u.rateLimits.map((r: SessionRateLimit) => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt })),
    usd: u.cost?.usd ?? null,
  }
  await update($, conso, () => next)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await $.command.register({ name: 'conso', description: 'Ouvrir le panneau Conso (contexte, 5 h, semaine)' })
    void $.ui.open({ id: PANE, title: 'Conso' })
    await refresh($)
    $.clock.every(5000, () => { refresh($).catch(() => undefined) })
    return result
  })

  // Session lancée depuis le téléphone : on rouvre le panneau quand l'app de bureau se connecte.
  on('session.attach', async ($, e, next) => {
    const r = await next(e)
    if (e.surface !== 'mobile') void $.ui.open({ id: PANE, title: 'Conso' })
    return r
  })

  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    refresh($).catch(() => undefined)
    return result
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await refresh($)
    return result
  })

  on('command.run', { command: 'conso' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Conso' })
    return { text: 'Panneau Conso ouvert.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const c = await read($, conso)
    const items: { key: string; name: string; pct: number }[] = []
    if (c !== null) {
      if (c.percent !== null) items.push({ key: 'ctx', name: c.tokens === null ? 'Contexte' : `Contexte (${k(c.tokens)}/${k(c.window)})`, pct: c.percent })
      for (const l of c.limits) items.push({ key: l.kind, name: short(l.kind), pct: l.percentUsed })
    }
    if (items.length === 0) return <Text dimColor>Conso pas encore disponible.</Text>
    const terminal = e.surface === 'terminal'

    return (
      <Box flexDirection="column" gap="md">
        {items.map(it => {
          const p = Math.max(0, Math.min(100, Math.round(it.pct)))
          return (
            <Box key={it.key} flexDirection="column" gap="xs">
              <Text>{p}% {it.name}</Text>
              <Box width="100%" height={terminal ? 1 : 0.3} backgroundColor={terminal ? 'userMessageBackground' : 'promptBorder'}>
                <Box width={`${p}%`} height={terminal ? 1 : 0.3} backgroundColor={tone(p)} />
              </Box>
            </Box>
          )
        })}
      </Box>
    )
  })
}
