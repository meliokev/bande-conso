import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { Conso } from '../types'

const conso = atom({ plugin: 'bande-conso', key: 'conso' } as const, null)

const short = (kind: string) =>
  kind === 'five_hour' ? '5 h' : kind === 'seven_day' ? 'Semaine' : 'Limite'

const k = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M` : `${Math.round(n / 1000)}k`)

// Espace fine insécable avant %, comme en typographie française.
const pct = (n: number) => `${Math.round(n)}\u202f%`

const tone = (pct: number) => (pct >= 85 ? 'error' : pct >= 60 ? 'warning' : 'success')

function ring(pct: number) {
  const p = Math.max(0, Math.min(100, pct))
  const color = p >= 85 ? '#e5484d' : p >= 60 ? '#f5a524' : '#30a46c'
  const len = 2 * Math.PI * 6
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="#8883" stroke-width="2.25"/><circle cx="8" cy="8" r="6" fill="none" stroke="${color}" stroke-width="2.25" stroke-linecap="round" stroke-dasharray="${((p / 100) * len).toFixed(2)} ${len.toFixed(2)}" transform="rotate(-90 8 8)"/></svg>`
}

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
    await refresh($)
    $.clock.every(5000, () => { refresh($).catch(() => undefined) })
    return result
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

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const c = await read($, conso)
    if (e.props.hasSurvey || c === null) return next(e)

    const ui = $.ui.resolve(e)
    const { Box, Text } = ui
    const svg = 'Svg' in ui ? ui.Svg : null

    const items: { key: string; name: string; pct: number; detail?: string }[] = []
    if (c.percent !== null) items.push({ key: 'ctx', name: 'Contexte', pct: c.percent, detail: c.tokens === null ? undefined : `${k(c.tokens)} / ${k(c.window)}` })
    for (const l of c.limits) items.push({ key: l.kind, name: short(l.kind), pct: l.percentUsed })
    if (items.length === 0) return next(e)

    return (
      <Box gap="lg" alignItems="center">
        {items.map(it => {
          const t = tone(it.pct)
          return (
            <Box key={it.key} gap="xs" alignItems="center">
              {svg ? h(svg, { source: ring(it.pct), alt: `${it.name} ${Math.round(it.pct)} %`, width: 16, height: 16 }) : <Text color={t}>●</Text>}
              <Text size="footnote" dimColor>{it.name}</Text>
              <Text size="footnote" weight="semibold" tabular color={t === 'success' ? undefined : t}>{pct(it.pct)}</Text>
              {it.detail && <Text size="caption" dimColor tabular>{it.detail}</Text>}
            </Box>
          )
        })}
      </Box>
    )
  })
}
