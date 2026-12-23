import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { Conso, Detail, Ligne } from '../types'

const conso = atom({ plugin: 'bande-conso', key: 'conso' } as const, null)

const PANE = 'conso'
const detail = atom({ plugin: 'bande-conso', key: 'detail' } as const, null)

const court = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : `${Math.round(n)}`)
const part = (n: number, max: number) => `${(max > 0 ? (n / max) * 100 : 0).toFixed(1).replace('.', ',')} %`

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
  // « summary » : estimation locale, sans appel réseau.
  const b = (await $.session.usage({ breakdown: 'summary' })).context.breakdown
  if (!b) return
  const lignes: Ligne[] = b.categories
    .filter(c => c.tokens > 0 || c.kind === 'free')
    .map(c => ({ id: c.id ?? c.name, nom: c.name, tokens: c.tokens, couleur: c.color, genre: c.kind }))
  const d: Detail = { utilises: b.totalTokens, max: b.rawMaxTokens, pourcent: b.percentage, lignes }
  await update($, detail, () => d)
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
    const d = await read($, detail)
    const terminal = e.surface === 'terminal'
    const fond = terminal ? 'userMessageBackground' : 'promptBorder'
    const haut = terminal ? 1 : 0.3

    const limites = (c?.limits ?? []).map(l => {
      const p = Math.max(0, Math.min(100, Math.round(l.percentUsed)))
      return (
        <Box key={`q-${l.kind}`} flexDirection="column" gap="xs">
          <Text>{p}% {short(l.kind)}</Text>
          <Box width="100%" height={haut} backgroundColor={fond}>
            <Box width={`${p}%`} height={haut} backgroundColor={tone(p)} />
          </Box>
        </Box>
      )
    })

    if (!d) {
      return (
        <Box flexDirection="column" gap="md">
          <Text dimColor>Contexte : mesure en cours…</Text>
          {limites}
        </Box>
      )
    }

    const dans = d.lignes.filter(l => l.genre !== 'deferred')
    const differes = d.lignes.filter(l => l.genre === 'deferred')
    const ligne = (l: Ligne, avecPart: boolean) => (
      <Box key={`l-${l.id}`} flexDirection="row" justifyContent="space-between" gap="sm">
        <Box flexDirection="row" gap="sm">
          <Text color={l.genre === 'free' ? 'inactive' : l.couleur}>■</Text>
          <Text dimColor={l.genre !== 'used'}>{l.nom}</Text>
        </Box>
        <Box flexDirection="row" gap="md">
          <Text dimColor>{court(l.tokens)}</Text>
          <Text dimColor>{avecPart ? part(l.tokens, d.max) : '—'}</Text>
        </Box>
      </Box>
    )

    return (
      <Box flexDirection="column" gap="md">
        <Box flexDirection="column" gap="sm">
          <Text bold>Contexte</Text>
          <Box flexDirection="row" justifyContent="space-between">
            <Text bold>{Math.round(d.pourcent)} % utilisé</Text>
            <Text dimColor>{court(d.utilises)} / {court(d.max)}</Text>
          </Box>
          <Box key="barre" flexDirection="row" width="100%" height={haut} backgroundColor={fond}>
            {dans.filter(l => l.genre === 'used').map(l => (
              <Box key={`b-${l.id}`} width={`${Math.max(0, Math.round((l.tokens / Math.max(1, d.max)) * 100))}%`} backgroundColor={l.couleur} />
            ))}
          </Box>
          <Box flexDirection="column">{dans.map(l => ligne(l, true))}</Box>
          {differes.length > 0 && <Box flexDirection="column">{differes.map(l => ligne(l, false))}</Box>}
        </Box>
        {limites}
      </Box>
    )
  })
}
