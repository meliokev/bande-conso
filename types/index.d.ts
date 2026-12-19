export type Conso = {
  tokens: number | null
  window: number
  percent: number | null
  threshold?: number | null
  limits: { kind: string; percentUsed: number; resetsAt?: string }[]
  usd: number | null
}

declare module 'claude-code' {
  interface PluginState {
    'bande-conso': { conso: Conso | null }
  }
}
