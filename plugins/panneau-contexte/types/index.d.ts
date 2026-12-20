export type Ligne = {
  id: string
  nom: string
  tokens: number
  couleur: string
  genre: 'used' | 'free' | 'buffer' | 'deferred'
}

export type Contexte = {
  utilises: number
  max: number
  pourcent: number
  lignes: Ligne[]
  outilsMcp: number
  modele: string
}

declare module 'claude-code' {
  interface PluginState {
    'panneau-contexte': { contexte: Shaped<Contexte | null> }
  }
}
