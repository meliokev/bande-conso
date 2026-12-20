import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Contexte, Ligne } from '../types'

const PANE = 'panneau-contexte'
const TITRE = 'Activité'
const contexte = atom({ plugin: 'panneau-contexte', key: 'contexte' } as const, null, {
  shape: 'contexte-1',
})

// 99 800 -> « 99.8k », 1 000 000 -> « 1M », comme la carte de Claude Desktop.
export const court = (n: number): string => {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${+(n / 1_000).toFixed(1)}k`
  return `${Math.round(n)}`
}

const pourcent = (n: number, max: number): string =>
  `${(max > 0 ? (n / max) * 100 : 0).toFixed(1).replace('.', ',')} %`

let enCours = false

async function mesurer($: EngineInterface): Promise<void> {
  if (enCours) return
  enCours = true
  try {
    // « summary » : estimation locale, aucun appel réseau, gratuit.
    const usage = await $.session.usage({ breakdown: 'summary' })
    const b = usage.context.breakdown
    if (!b) return
    const lignes: Ligne[] = b.categories
      .filter(c => c.tokens > 0 || c.kind === 'free')
      .map(c => ({
        id: c.id ?? c.name,
        nom: c.name,
        tokens: c.tokens,
        couleur: c.color,
        genre: c.kind,
      }))
    const valeur: Contexte = {
      utilises: b.totalTokens,
      max: b.rawMaxTokens,
      pourcent: b.percentage,
      lignes,
      outilsMcp: b.mcpTools.length,
      modele: b.model,
    }
    await update($, contexte, () => valeur)
  } finally {
    enCours = false
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    await $.command.register({
      name: 'contexte',
      description: 'Ouvrir le panneau Activité (carte Contexte)',
    })
    // « widget » : posé dans la colonne de droite (session rail) de l'app de bureau.
    void $.ui.open({ id: PANE, title: TITRE, placement: 'widget' })
    void mesurer($)
    return r
  })

  // Une session lancée depuis l'iPhone n'affiche pas de panneau : on le
  // rouvre quand l'app de bureau (ou le terminal, VS Code) se connecte.
  on('session.attach', async ($, e, next) => {
    const r = await next(e)
    if (e.surface !== 'mobile') {
      void $.ui.open({ id: PANE, title: TITRE, placement: 'widget' })
      void mesurer($)
    }
    return r
  })

  on('command.run', { command: 'contexte' }, async $ => {
    await $.ui.open({ id: PANE, title: TITRE })
    await mesurer($)
    return { text: 'Panneau Activité ouvert.' }
  })

  // Après chaque tour, l'engine remesure : on met la carte à jour.
  on('session.measure', async ($, e, next) => {
    const r = await next(e)
    void mesurer($)
    return r
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const c = await read($, contexte)
    const terminal = e.surface === 'terminal'

    if (!c) {
      return <Text dimColor>Contexte : mesure en cours…</Text>
    }

    const dansFenetre = c.lignes.filter(l => l.genre !== 'deferred')
    const differes = c.lignes.filter(l => l.genre === 'deferred')
    const utilisees = dansFenetre.filter(l => l.genre === 'used')

    const ligne = (l: Ligne, avecPourcent: boolean) => (
      <Box key={`l-${l.id}`} flexDirection="row" justifyContent="space-between" gap="sm">
        <Box flexDirection="row" gap="sm">
          <Text color={l.genre === 'free' ? 'inactive' : l.couleur}>■</Text>
          <Text dimColor={l.genre !== 'used'}>{l.nom}</Text>
        </Box>
        <Box flexDirection="row" gap="md">
          <Text dimColor>{court(l.tokens)}</Text>
          <Text dimColor>{avecPourcent ? pourcent(l.tokens, c.max) : '—'}</Text>
        </Box>
      </Box>
    )

    return (
      <Box flexDirection="column" gap="sm">
        <Text bold>Contexte</Text>
        <Box flexDirection="row" justifyContent="space-between">
          <Text bold>{Math.round(c.pourcent)} % utilisé</Text>
          <Text dimColor>
            {court(c.utilises)} / {court(c.max)}
          </Text>
        </Box>
        <Box
          key="barre"
          flexDirection="row"
          width="100%"
          height={terminal ? 1 : 0.3}
          backgroundColor={terminal ? 'userMessageBackground' : 'promptBorder'}
        >
          {utilisees.map(l => (
            <Box
              key={`b-${l.id}`}
              width={`${Math.max(0, Math.round((l.tokens / Math.max(1, c.max)) * 100))}%`}
              backgroundColor={l.couleur}
            />
          ))}
        </Box>
        <Box flexDirection="column">{dansFenetre.map(l => ligne(l, true))}</Box>
        {differes.length > 0 && (
          <Box flexDirection="column">{differes.map(l => ligne(l, false))}</Box>
        )}
        {c.outilsMcp > 0 && (
          <Box flexDirection="row" justifyContent="space-between">
            <Text dimColor>› Outils MCP</Text>
            <Text dimColor>{c.outilsMcp}</Text>
          </Box>
        )}
      </Box>
    )
  })
}
