import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { Conso } from '../types'

const conso = atom({ plugin: 'bande-conso', key: 'conso' } as const, null)

const short = (kind: string) =>
  kind === 'five_hour' ? '5 h' : kind === 'seven_day' ? 'Semaine' : 'Limite'

const k = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : `${Math.round(n / 1000)}k`)

const tone = (pct: number) => (pct >= 85 ? 'error' : pct >= 60 ? 'warning' : 'success')

function ring(pct: number) {
  const p = Math.max(0, Math.min(100, pct))
  const color = p >= 85 ? '#ef4444' : p >= 60 ? '#f59e0b' : '#22c55e'
  const len = 2 * Math.PI * 6
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="#8884" stroke-width="2.5"/><circle cx="8" cy="8" r="6" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="${((p / 100) * len).toFixed(2)} ${len.toFixed(2)}" transform="rotate(-90 8 8)"/></svg>`
}

// Le seuil de compactage automatique, lu dans le détail du contexte
// (estimation locale, sans requête) au démarrage et à chaque fin de réponse.
let threshold: number | null = null

async function refresh($: EngineInterface, withThreshold = false) {
  const u = await $.session.usage(withThreshold || threshold === null ? { breakdown: 'summary' } : undefined)
  const breakdown = u.context.breakdown

  if (breakdown) {
    threshold = breakdown.isAutoCompactEnabled ? breakdown.autoCompactThreshold ?? null : null
  }

  const next: Conso = {
    tokens: u.context.tokens ?? null,
    window: u.context.window,
    percent: u.context.percent ?? null,
    threshold,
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
    await refresh($, true)
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const c = await read($, conso)
    if (e.props.hasSurvey || c === null) return next(e)

    const ui = $.ui.resolve(e)
    const { Box, Text } = ui
    const svg = 'Svg' in ui ? ui.Svg : null

    const items: { key: string; name: string; pct: number }[] = []
    // Le contexte se compte par rapport au seuil de compactage quand il est connu.
    if (c.tokens !== null && c.threshold) items.push({ key: 'ctx', name: `Contexte (${k(c.tokens)}/${k(c.threshold)} avant compactage)`, pct: (c.tokens / c.threshold) * 100 })
    else if (c.percent !== null) items.push({ key: 'ctx', name: c.tokens === null ? 'Contexte' : `Contexte (${k(c.tokens)}/${k(c.window)})`, pct: c.percent })
    for (const l of c.limits) items.push({ key: l.kind, name: short(l.kind), pct: l.percentUsed })
    if (items.length === 0) return next(e)

    return (
      <Box gap="md" alignItems="center">
        {items.map(it => (
          <Box key={it.key} gap="xs" alignItems="center">
            {svg ? h(svg, { source: ring(it.pct), alt: `${it.name} ${it.pct} %`, width: 14, height: 14 }) : <Text color={tone(it.pct)}>●</Text>}
            <Text dimColor>{Math.round(it.pct)}% {it.name}</Text>
          </Box>
        ))}
      </Box>
    )
  })
}
