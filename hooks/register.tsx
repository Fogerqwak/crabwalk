import { atom, read, update } from 'claude-code'
import type { Hook, Register } from 'claude-code'

import { CRAB_COLS, CRAB_ROWS, HEADROOM, OVERLAP } from './walker.js'
import type { Activity } from './walker.js'

type Engine = Parameters<Hook<'command.run'>>[0]

// What the crab on the message box does: works while a turn runs, then the opening
// of the last turn's ending (party, oops, none), or asleep.
const band = atom({ plugin: 'crabwalk', key: 'band' } as const, 'asleep')
const turn = atom({ plugin: 'crabwalk', key: 'turn' } as const, 0)
const tool = atom({ plugin: 'crabwalk', key: 'tool' } as const, null)
const isWalking = atom({ plugin: 'crabwalk', key: 'isWalking' } as const, true)

const USAGE = 'Crab: /crab size 24-160, /crab off|on, /crab talk off|on, /crab lang en|ru'
const clampSize = (n: number) => Math.min(160, Math.max(24, Math.round(n)))

// Which scene a tool gets. Bash is split by its command: building and testing get
// the hammer, anything else the terminal.
const BUILD = /\b(npm|npx|pnpm|yarn|bun|make|cargo|go|tsc|pytest|jest|vitest|gradle|mvn|docker|build|test|install|validate)\b/
const SCENES: Array<[RegExp, Activity]> = [
  [/^(Read|NotebookRead)$/, 'read'],
  [/^(Grep|Glob|LS)$/, 'search'],
  [/^(Edit|Write|MultiEdit|NotebookEdit)$/, 'write'],
  [/^(WebFetch|WebSearch)$|Browser|chrome|firefox/i, 'web'],
  [/^(Agent|Task|SendMessage)$/, 'team'],
  [/^(TodoWrite|Task(Create|Update|List|Get))$|update_plan/, 'list'],
  [/^Skill$/, 'magic'],
  [/^ToolSearch$/, 'toolbox'],
  [/^mcp__/, 'plug'],
]

function activityOf(name: string, input: unknown): Activity {
  if (name === 'Bash') {
    const command = String((input as { command?: unknown } | null)?.command ?? '')
    return BUILD.test(command) ? 'hammer' : 'terminal'
  }
  return SCENES.find(([pattern]) => pattern.test(name))?.[1] ?? 'hammer'
}

async function sizeOf($: Engine, configured: number): Promise<number> {
  return clampSize(Number((await $.store.get('crabSize')) ?? configured))
}

export const register: Register = (on, options) => {
  // The settings field (userConfig crabSize), unless /crab size set one since.
  const configured = clampSize(Number(options.crabSize ?? 72))
  const language = options.language === 'ru' ? 'ru' : 'en'

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'crab', description: 'The crab: size 24-160, off|on, talk off|on, lang en|ru' })
    const walk = await $.store.get('walk')
    await update($, isWalking, () => walk !== false)
    return next(e)
  })

  on('command.run', { command: 'crab' }, async ($, e) => {
    const args = e.args.trim().toLowerCase()
    const size = args.match(/^size\s+(\d+)$/)
    if (size) {
      const value = clampSize(Number(size[1]))
      await $.store.set('crabSize', value)
      return { text: `Crab size: ${value}.` }
    }
    const talk = args.match(/^talk\s+(on|off)$/)
    if (talk) {
      await $.store.set('talk', talk[1] === 'on')
      return { text: talk[1] === 'on' ? 'The crab talks again.' : 'The crab keeps quiet.' }
    }
    const lang = args.match(/^lang\s+(en|ru)$/)
    if (lang) {
      await $.store.set('lang', lang[1])
      return { text: lang[1] === 'ru' ? 'Краб говорит по-русски.' : 'The crab speaks English.' }
    }
    const toggle = args.match(/^(?:walk\s+)?(on|off)$/)
    if (toggle) {
      const enabled = toggle[1] === 'on'
      await $.store.set('walk', enabled)
      await update($, isWalking, () => enabled)
      return { text: enabled ? 'The crab is back on the message box.' : 'The crab is off.' }
    }
    return { text: USAGE }
  })

  on('prompt.submit', async ($, e, next) => {
    await update($, band, () => 'work')
    await update($, tool, () => null)
    return next(e)
  })

  // The crab acts out the tool while it runs, then goes back to thinking.
  on('tool.call', async ($, e, next) => {
    const scene = activityOf(e.tool, (e as { input?: unknown }).input)
    await update($, tool, () => scene)
    try {
      return await next(e)
    } finally {
      await update($, tool, () => null)
    }
  })

  on('turn.complete', async ($, e, next) => {
    await update($, turn, n => (n ?? 0) + 1)
    await update($, band, () => (e.reason === 'answer' ? 'party' : e.reason === 'aborted' ? 'none' : 'oops'))
    return next(e)
  })

  // The crab lives on the message box's top edge: it works there during a turn and
  // strolls there after. Its region reaches OVERLAP rows down over the box, to see
  // the box's edges and to hide behind it.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || !(await read($, isWalking))) return next(e)
    const mood = await read($, band)
    // Each pixel is `scale` columns wide, half as many rows tall; shrink to fit the room.
    let scale = (await sizeOf($, configured)) / 96
    const rowsAt = (s: number) => Math.ceil((Math.max(CRAB_COLS, HEADROOM + CRAB_ROWS) * s) / 2) + 1
    while (scale > 0.5 && rowsAt(scale) > e.props.floatRows) scale -= 0.25
    if (rowsAt(scale) > e.props.floatRows || e.props.floatColumns < 26 * scale + 8) return next(e)
    const activity = ((await read($, tool)) ?? 'think') as Activity
    const { Box, Client } = $.ui.resolve(e)
    return (
      <Box>
        <Box position="absolute" anchor="above" bottom={-OVERLAP} right={0} width={e.props.floatColumns} height={rowsAt(scale) + OVERLAP}>
          <Client key="crab" module="./walker.tsx" props={{ mood, activity, turn: await read($, turn), scale, lang: ((await $.store.get('lang')) ?? language) === 'ru' ? 'ru' : 'en', talk: (await $.store.get('talk')) !== false }} width="100%" height="100%" />
        </Box>
      </Box>
    )
  })
}
