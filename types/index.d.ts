export type Conso = {
  tokens: number | null
  window: number
  percent: number | null
  limits: { kind: string; percentUsed: number; resetsAt?: string }[]
  usd: number | null
}

export type Ligne = {
  id: string
  nom: string
  tokens: number
  couleur: string
  genre: 'used' | 'free' | 'buffer' | 'deferred'
}

export type Detail = { utilises: number; max: number; pourcent: number; lignes: Ligne[] }

declare module 'claude-code' {
  interface PluginState {
    'bande-conso': { conso: Conso | null; detail: Detail | null }
  }
}
