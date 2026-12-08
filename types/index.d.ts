export type Band = 'work' | 'party' | 'oops' | 'none' | 'asleep'

declare module 'claude-code' {
  interface PluginState {
    crabwalk: { band: Band; turn: number; tool: string | null; isWalking: boolean }
  }
}
