import type { ClientModule, ClientSurface, JsonValue } from 'claude-code'

import { LINES } from './lines.js'
import type { Lang, Topic } from './lines.js'

// The crab on the message box, drawn in cells. Each pixel is `scale` columns wide
// and half as many rows tall (scale may be a fraction); blank passes the pointer on.
//
// The region reaches a few rows down over the message box, so `surface.beneath`
// names the box's edges, and what falls on the box is cut: the crab can hide
// behind it. The crab climbs up the box's left or right wall, or rises from
// behind its top edge, and hops over onto it; works there while a turn runs;
// then celebrates or tumbles, strolls between the box's ends with hops, stops
// and glances, and sleeps, breathing, with z's drifting up. A click makes it
// jump. Asleep it redraws a few times a second, and not at all while the window
// is in the background; nothing moves under reduced motion.
//
// Motion is in fractions of a cell on a 40 ms clock, so it glides; times below
// are in seconds and turned into ticks.

export type Mood = 'work' | 'party' | 'oops' | 'none' | 'asleep'
export type Activity = 'hammer' | 'terminal' | 'read' | 'write' | 'search' | 'web' | 'team' | 'list' | 'plug' | 'magic' | 'toolbox' | 'think'
export type WalkerProps = { mood: Mood; activity: Activity; turn: number; scale: number; lang: Lang; talk: boolean }

type Phase = 'climb' | 'rise' | 'mount' | 'work' | 'intro' | 'stroll' | 'sleep'
type Side = 'left' | 'right' | 'top'

type Live = {
  turn: number
  mood: Mood
  activity: Activity
  phase: Phase
  side: Side
  from: number // mounting: the column it steps off the wall at, and where it lands
  to: number
  tick: number // ticks into the phase
  x: number // left edge, columns, fractional
  lift: number // pixels below standing height: climbing or rising
  walked: number // pixels walked or climbed, for the legs
  dir: 1 | -1
  pause: number
  look: number
  jump: number // ticks left in a hop
  idle: number
}

// The speech bubble: what it says, ticks left on screen, ticks before it may speak again.
type Speech = { line: string; left: number; quiet: number; lang: Lang; talk: boolean }
export const speech: Speech = { line: '', left: 0, quiet: 0, lang: 'en', talk: true }

export function say(topic: Topic, chance = 1): void {
  if (!speech.talk || speech.quiet > 0 || Math.random() >= chance) return
  const options = LINES[speech.lang][topic]
  speech.line = options[Math.floor(Math.random() * options.length)] ?? ''
  speech.left = ticks(2.8)
  speech.quiet = ticks(5)
}

function hush(elapsed: number): void {
  speech.left = Math.max(0, speech.left - elapsed)
  speech.quiet = Math.max(0, speech.quiet - elapsed)
}

const TICK_MS = 40
const ticks = (seconds: number) => Math.round((seconds * 1000) / TICK_MS)
const INTRO = ticks(2.5)
const STROLL = ticks(10)
const WAKE = ticks(6) // a woken crab's walk before it dozes off again
const HOP = ticks(0.8)
const HOP_HEIGHT = 4 // pixels
const SPEED = 4 // pixels a second, walking
const CLIMB = 7 // pixels a second, climbing
const MOUNT = ticks(0.55) // the hop from the wall onto the box
// Pixels of a climber still below the box's top when it stops: its middle is then
// level with a standing crab's.
const CLIMB_STOP = (16 - 7) / 2
const DOZE = 6 // asleep, the picture moves on every sixth tick
const BREATH = ticks(3.2)
const Z_CYCLE = ticks(3)
const STRIDE = 1.5 // pixels per leg swap
export const HEADROOM = 5 // pixels above a standing crab, for hops and z's
export const CRAB_ROWS = 7
export const CRAB_COLS = 16
export const OVERLAP = 3 // rows the region reaches down over the message box

type Grid = Array<Array<string | null>>
const O = '#d77757'
const X = '#1b1b1f'

type Pose = { eyes: 'side' | 'front' | 'up' | 'down' | 'closed'; legs: 'a' | 'b' | 'both' | 'none'; claws: 'side' | 'up' }

function grid({ eyes, legs, claws }: Pose): Grid {
  const g: Grid = Array.from({ length: CRAB_ROWS }, () => Array<string | null>(CRAB_COLS).fill(null))
  const fill = (c: number, r: number, w: number, h: number, color: string) => {
    for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (g[y]) g[y]![x] = color
  }
  fill(3, 0, 10, 5, O)
  if (claws === 'side') { fill(1, 2, 2, 2, O); fill(13, 2, 2, 2, O) } else { fill(1, 0, 2, 2, O); fill(13, 0, 2, 2, O) }
  const ex = eyes === 'side' ? 1 : 0
  if (eyes === 'closed') { fill(5, 2, 1, 1, X); fill(10, 2, 1, 1, X) }
  else if (eyes === 'up') { fill(5, 1, 1, 1, X); fill(10, 1, 1, 1, X) }
  else if (eyes === 'down') { fill(5, 2, 1, 2, X); fill(10, 2, 1, 2, X) }
  else { fill(5 + ex, 1, 1, 2, X); fill(10 + ex, 1, 1, 2, X) }
  for (const [col, pair] of [[4, 'a'], [9, 'a'], [6, 'b'], [11, 'b']] as const) {
    if (legs !== 'none') fill(col, 5, 1, legs === pair ? 1 : 2, O)
  }
  return g
}

const flipX = (g: Grid): Grid => g.map(row => [...row].reverse())
const flipY = (g: Grid): Grid => [...g].reverse()
// A quarter turn to the left: the legs end up on the right, the face on top.
const turnLeft = (g: Grid): Grid => (g[0] ?? []).map((_, c) => g.map(row => row[row.length - 1 - c] ?? null))

// ---- Work: the crab at the left of a 26 by 9 canvas, two rows of headroom ----

const SCENE_COLS = 26
const SCENE_ROWS = 9
const WOOD = '#8a5a3c'
const STEEL = '#8b93a1'
const PAPER = '#f1efe8'
const LINE = '#9aa0aa'
const SPARK = '#ffd166'
const GLASS = '#c9c9d1'

// What the crab does while a tool runs, at this tick.
export function scene(activity: Activity, tick: number): Grid {
  const g: Grid = Array.from({ length: SCENE_ROWS }, () => Array<string | null>(SCENE_COLS).fill(null))
  const fill = (c: number, r: number, w: number, h: number, color: string) => {
    for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (g[y] && x >= 0 && x < SCENE_COLS) g[y]![x] = color
  }
  const put = (crab: Grid) => crab.forEach((row, r) => row.forEach((color, c) => { if (color) g[r + 2]![c] = color }))
  const cycle = (seconds: number) => (tick % ticks(seconds)) / ticks(seconds) // 0 to 1
  const SECONDS: Partial<Record<Activity, number>> = { hammer: 0.7, think: 1.6, terminal: 2.4, web: 2.4, team: 2.2, list: 3.2, plug: 1.8, magic: 1.8, toolbox: 1.6 }
  const p = cycle(SECONDS[activity] ?? 1.4)
  const wave = (k = 1) => Math.sin(2 * Math.PI * p * k) // -1 to 1

  if (activity === 'hammer') {
    const down = p >= 0.55 && p < 0.8
    put(grid({ eyes: 'side', legs: 'both', claws: 'side' }))
    fill(18, 8, 5, 1, '#3a1d1d')
    fill(18, down ? 7 : 6, 5, down ? 1 : 2, '#e5484d')
    if (down) {
      fill(15, 4, 4, 1, WOOD); fill(19, 3, 2, 3, STEEL)
      if (p < 0.7) { fill(17, 2, 1, 1, SPARK); fill(23, 3, 1, 1, SPARK); fill(22, 1, 1, 1, SPARK) }
    } else {
      const raised = p < 0.45
      fill(14, raised ? 0 : 1, 1, raised ? 4 : 3, WOOD); fill(13, raised ? 0 : 1, 3, 2, STEEL)
    }
  } else if (activity === 'read') {
    put(grid({ eyes: p < 0.5 ? 'side' : 'front', legs: 'both', claws: 'side' }))
    fill(3, 6, 5, 3, PAPER); fill(8, 6, 5, 3, '#e2ded3')
    fill(4, 7, 3, 1, LINE); fill(9, 7, p < 0.85 ? 3 : 2, 1, LINE)
    fill(1, 6, 2, 2, O); fill(13, 6, 2, 2, O)
  } else if (activity === 'write') {
    const k = Math.floor(p * 6)
    put(grid({ eyes: 'side', legs: 'both', claws: 'side' }))
    fill(17, 2, 7, 7, PAPER); fill(18, 4, 5, 1, '#c9c6bc')
    if (k > 0) fill(18, 6, k, 1, '#3a3d44')
    fill(15, 5, 3 + k, 1, O); fill(18 + k, 3, 1, 3, '#f5c25b'); fill(18 + k, 6, 1, 1, X)
  } else if (activity === 'search') {
    const off = Math.round(2 * Math.sin(2 * Math.PI * p))
    put(grid({ eyes: 'side', legs: 'both', claws: 'side' }))
    const c = 19 + off
    fill(c, 0, 3, 1, GLASS); fill(c, 4, 3, 1, GLASS); fill(c - 1, 1, 1, 3, GLASS); fill(c + 3, 1, 1, 3, GLASS)
    fill(c - 2, 4, 1, 1, WOOD); fill(c - 3, 5, 1, 1, WOOD); fill(15, 5, c - 18, 1, O)
  } else if (activity === 'terminal') {
    // A little laptop: green lines scroll up, the cursor blinks, the claw taps.
    put(grid({ eyes: 'side', legs: 'both', claws: 'side' }))
    fill(16, 0, 9, 6, '#3a3d44'); fill(17, 1, 7, 4, '#15171b'); fill(15, 6, 11, 1, STEEL); fill(16, 7, 9, 1, '#6b7280')
    const lines = Math.floor(p * 8)
    for (let i = 0; i < 4; i++) {
      const n = lines - (3 - i)
      if (n >= 0) fill(17, 1 + i, 1 + ((n * 5 + i * 3) % 6), 1, i === 3 ? '#7be495' : '#3f8f5a')
    }
    if (tick % ticks(0.5) < ticks(0.25)) fill(23, 4, 1, 1, '#7be495')
    fill(14, tick % ticks(0.3) < ticks(0.15) ? 5 : 6, 2, 1, O)
  } else if (activity === 'web') {
    // A globe turning: land slides across, the crab watches it spin.
    put(grid({ eyes: 'side', legs: 'both', claws: 'side' }))
    const LAND = [[0, 1, 2], [1, 2, 0, 4], [3, 4, 5], [0, 4, 5], [2, 3]]
    fill(19, 0, 4, 1, '#7aa2ff'); fill(18, 1, 6, 4, '#7aa2ff'); fill(19, 5, 4, 1, '#7aa2ff')
    LAND.forEach((cols, r) => cols.forEach(c => fill(18 + ((c + Math.floor(p * 6)) % 6), r, 1, 1, '#7be495')))
    fill(20, 6, 2, 1, WOOD); fill(19, 7, 4, 1, WOOD)
  } else if (activity === 'team') {
    // A helper: a little crab scurries back and forth; the big one waves it on.
    put(grid({ eyes: 'side', legs: 'both', claws: tick % ticks(0.6) < ticks(0.3) ? 'up' : 'side' }))
    const x = 17 + Math.round(3.5 + 3.5 * wave())
    fill(x, 6, 3, 2, O); fill(x - 1, 6, 1, 1, O); fill(x + 3, 6, 1, 1, O)
    fill(x + (Math.cos(2 * Math.PI * p) > 0 ? 2 : 0), 6, 1, 1, X)
    const step = tick % ticks(0.2) < ticks(0.1)
    fill(x, 8, 1, 1, O); fill(x + 2, step ? 8 : 7, 1, 1, O)
  } else if (activity === 'list') {
    // A clipboard: lines get ticked off one by one.
    put(grid({ eyes: 'side', legs: 'both', claws: 'side' }))
    fill(17, 0, 7, 9, '#b98a5a'); fill(18, 1, 5, 7, PAPER); fill(19, 0, 3, 1, STEEL)
    const done = Math.floor(p * 4)
    for (let i = 0; i < 3; i++) {
      fill(20, 2 + i * 2, 3, 1, LINE)
      if (i < done) fill(18, 2 + i * 2, 1, 1, '#3f8f5a')
    }
    fill(15, 5, 2, 1, O)
  } else if (activity === 'plug') {
    // A plug on a cable goes into the socket; a spark when it connects.
    put(grid({ eyes: 'side', legs: 'both', claws: 'side' }))
    fill(22, 2, 3, 4, '#3a3d44'); fill(23, 3, 1, 2, '#15171b')
    const reach = Math.min(1, p / 0.6)
    const tip = 15 + Math.round(reach * 5)
    fill(15, 5, tip - 15, 1, '#55595f'); fill(tip, 3, 2, 3, '#e2ded3'); fill(tip + 2, 3, 1, 1, STEEL); fill(tip + 2, 5, 1, 1, STEEL)
    if (p > 0.6 && p < 0.8) { fill(21, 1, 1, 1, SPARK); fill(25, 1, 1, 1, SPARK); fill(24, 6, 1, 1, SPARK) }
    fill(13, 4, 2, 2, O)
  } else if (activity === 'magic') {
    // A wand flicks; sparkles twinkle around its star.
    put(grid({ eyes: 'up', legs: 'both', claws: 'side' }))
    const high = p < 0.5
    fill(15, 4, 1, 1, WOOD); fill(16, high ? 3 : 4, 1, 1, WOOD); fill(17, high ? 2 : 4, 1, 1, WOOD)
    fill(18, high ? 1 : 4, 1, 1, SPARK)
    const spots = [[20, 0], [22, 2], [19, 4], [24, 1], [21, 5], [23, 4]]
    spots.forEach(([c, r], i) => { if ((Math.floor(tick / ticks(0.15)) + i * 2) % 5 === 0) fill(c!, r!, 1, 1, i % 2 ? SPARK : '#b49bff') })
  } else if (activity === 'toolbox') {
    // Rummaging in a toolbox: tools fly out over the lid and drop back in.
    put(grid({ eyes: 'down', legs: 'both', claws: 'side' }))
    fill(17, 6, 8, 3, '#e5484d'); fill(17, 5, 8, 1, '#b8383c'); fill(20, 4, 2, 1, '#3a3d44')
    const t = (p * 2) % 1
    const h = Math.round(4 * Math.sin(Math.PI * t))
    fill(19 + Math.round(t * 3), 4 - h, 2, 1, p < 0.5 ? STEEL : WOOD)
    fill(15, 5, 2, 1, O)
  } else {
    put(grid({ eyes: 'up', legs: 'both', claws: 'side' }))
    const lit = Math.floor(p * 4)
    ;[[17, 3], [19, 2], [21, 1]].forEach(([c, r], i) => fill(c!, r!, 1, 1, i < lit ? GLASS : '#55595f'))
  }
  return g
}

// Height of a hop `left` ticks before it lands: one smooth arch.
const arch = (left: number) => HOP_HEIGHT * Math.sin((Math.PI * (HOP - left)) / HOP)

// Where the crab may walk: the message box's top and ends, in region cells.
type Ground = { top: number; left: number; right: number; width: number }

function groundOf(surface: Pick<ClientSurface<unknown>, 'beneath' | 'rows' | 'columns'>): Ground {
  const box = surface.beneath
    .filter(b => b.kind === 'interface' && b.y > 0)
    .reduce<{ x: number; y: number; columns: number } | null>((best, b) => (best === null || b.columns > best.columns ? b : best), null)
  if (box === null) return { top: surface.rows - OVERLAP, left: 0, right: surface.columns, width: surface.columns }
  return { top: box.y, left: box.x, right: box.x + box.columns, width: surface.columns }
}

export function fresh(turn: number, mood: Mood): Live {
  return { turn, mood, activity: 'think', phase: mood === 'asleep' ? 'sleep' : 'climb', side: 'top', from: 0, to: 0, tick: 0, x: -1, lift: 0, walked: 0, dir: 1, pause: 0, look: 0, jump: 0, idle: 0 }
}

export function advance(live: Live, ground: Ground, scale: number): void {
  const width = CRAB_COLS * scale
  const wall = CRAB_ROWS * scale // columns a climbing crab takes
  live.tick += 1
  if (live.jump > 0) live.jump -= 1
  hush(1)
  const settle = () => {
    live.phase = live.mood === 'work' ? 'work' : live.mood === 'party' || live.mood === 'oops' ? 'intro' : 'stroll'
    live.tick = 0
    if (live.phase === 'intro') { speech.quiet = 0; say(live.mood === 'oops' ? 'oops' : 'party') }
  }
  if (live.phase === 'climb' || live.phase === 'rise') {
    if (live.x < 0) {
      // First tick with a layout: up the left wall, the right wall, or from
      // behind the top edge, picked at random among those with room.
      const sides: Side[] = ['top']
      if (ground.left >= wall + 1) sides.push('left')
      if (ground.width - ground.right >= wall + 1) sides.push('right')
      live.side = sides[Math.floor(Math.random() * sides.length)] ?? 'top'
      live.phase = live.side === 'top' ? 'rise' : 'climb'
      const room = Math.max(0, ground.right - width - ground.left - 2)
      live.x = live.side === 'left' ? ground.left - wall : live.side === 'right' ? ground.right : ground.left + 1 + Math.random() * room
      live.dir = live.side === 'right' ? -1 : 1
      live.lift = live.side === 'top' ? CRAB_ROWS + 1 : CRAB_COLS + (OVERLAP * 2) / scale
      say('climb', 0.7)
    }
    // Eases out: quick from below, slowing as it reaches where it stops. A climber
    // stops with its middle where a standing crab's middle would be, at the box's
    // top, so the hop over starts from the same spot.
    const stop = live.phase === 'climb' ? CLIMB_STOP : 0
    const step = Math.max(0.08, Math.min((CLIMB * TICK_MS) / 1000, (live.lift - stop) * 0.12))
    live.lift -= step
    live.walked += step
    if (live.lift <= stop + 0.05) {
      live.lift = stop
      if (live.phase === 'rise') return settle()
      const middle = live.side === 'left' ? ground.left - wall / 2 : ground.right + wall / 2
      live.from = middle - width / 2
      live.to = live.side === 'left' ? ground.left + 1 : ground.right - width - 1
      live.phase = 'mount'
      live.tick = 0
    }
    return
  }
  if (live.phase === 'mount') {
    if (live.tick >= MOUNT) { live.x = live.to; settle() }
    return
  }
  if (live.phase === 'work') return
  if (live.phase === 'intro') {
    if (live.tick >= INTRO) { live.phase = 'stroll'; live.tick = 0 }
    return
  }
  if (live.phase !== 'stroll') return
  if (live.tick >= STROLL) { live.phase = 'sleep'; speech.quiet = 0; say('sleep', 0.6); return }
  if (live.look > 0) { live.look -= 1; return }
  if (live.pause > 0) { live.pause -= 1; return }
  const lo = ground.left + 1
  const hi = Math.max(lo, ground.right - width - 1)
  const step = (SPEED * TICK_MS) / 1000 // pixels
  live.x += live.dir * step * scale
  live.walked += step
  if (live.x <= lo || live.x >= hi) {
    live.x = Math.max(lo, Math.min(hi, live.x))
    live.dir = live.dir === 1 ? -1 : 1
    live.pause = ticks(0.5)
    return
  }
  if (live.jump > 0) return
  const roll = Math.random()
  if (roll < 0.004) say('stroll')
  else if (roll < 0.009) live.look = ticks(2)
  else if (roll < 0.016) live.jump = HOP
  else if (roll < 0.017) live.pause = ticks(0.7)
}

// The picture, where it goes (left column, top row) and the z's of a sleeper.
type Z = { left: number; top: number; text: string; color: string }
const FADE = ['#9a9aa2', '#c9c9d1', '#c9c9d1', '#a8a8b0', '#7a7a82', '#55555c']

export function frame(live: Live, ground: Ground, scale: number): { g: Grid; left: number; top: number; zs: Z[] } {
  const half = scale / 2
  const up = live.jump > 0 ? arch(live.jump) : 0
  const standTop = ground.top - CRAB_ROWS * half
  const at = (g: Grid, dy = 0) => ({ g, left: Math.max(0, live.x), top: standTop - dy * half, zs: [] as Z[] })
  const step = Math.floor(live.walked / STRIDE) % 2 === 0 ? 'a' : 'b'

  if (live.phase === 'climb' && live.x >= 0) {
    const g = turnLeft(grid({ eyes: 'side', legs: step, claws: 'side' }))
    return { g: live.side === 'right' ? flipX(g) : g, left: live.x, top: ground.top - (CRAB_COLS - live.lift) * half, zs: [] }
  }
  if (live.phase === 'mount') {
    // Over the edge: a short arch from the wall onto the box, easing in and out.
    const t = Math.min(1, live.tick / MOUNT)
    const ease = t * t * (3 - 2 * t)
    const g = grid({ eyes: 'side', legs: t < 0.75 ? 'a' : 'both', claws: t < 0.6 ? 'up' : 'side' })
    return { g: live.dir === 1 ? g : flipX(g), left: live.from + (live.to - live.from) * ease, top: standTop - 4 * Math.sin(Math.PI * t) * half, zs: [] }
  }
  if (live.phase === 'climb' || live.phase === 'rise') {
    return at(grid({ eyes: 'up', legs: 'both', claws: 'up' }), -Math.max(0, live.lift))
  }
  if (live.phase === 'work') return { g: scene(live.activity, live.tick), left: Math.max(0, Math.min(live.x, ground.right - SCENE_COLS * scale - 1)), top: ground.top - SCENE_ROWS * half, zs: [] }
  if (live.phase === 'sleep') {
    // Lying low, breathing slowly; three z's drift up and fade, one after another.
    const breath = 0.6 * (1 - Math.cos((2 * Math.PI * live.tick) / BREATH)) / 2
    const crab = at(grid({ eyes: 'closed', legs: 'none', claws: 'side' }), up - 2 + breath)
    if (up > 0) return crab
    const zs = [0, 1, 2].map(i => {
      const q = ((live.tick + (i * Z_CYCLE) / 3) % Z_CYCLE) / Z_CYCLE
      return { left: crab.left + CRAB_COLS * scale - 1 + q * 3, top: crab.top - q * 3, text: q < 0.45 ? 'z' : 'Z', color: FADE[Math.min(FADE.length - 1, Math.floor(q * FADE.length))]! }
    })
    return { ...crab, zs }
  }
  if (live.phase === 'intro' && live.mood === 'party') {
    const t = live.tick % HOP
    return at(grid({ eyes: 'up', legs: 'both', claws: t < HOP / 2 ? 'up' : 'side' }), arch(HOP - t))
  }
  if (live.phase === 'intro') {
    const g = grid({ eyes: 'closed', legs: 'both', claws: 'side' })
    return at(live.tick > INTRO / 4 && live.tick < (INTRO * 3) / 4 ? flipY(g) : g)
  }
  if (live.look > 0) {
    const blink = live.look % ticks(1) === 0
    return at(grid({ eyes: blink ? 'closed' : 'front', legs: 'both', claws: 'side' }), up)
  }
  const walking = live.pause === 0 && live.jump === 0
  const g = grid({ eyes: 'side', legs: walking ? step : 'both', claws: 'side' })
  // A slight sway while walking: the body rises a little between steps.
  const sway = walking ? 0.5 * Math.abs(Math.sin((Math.PI * live.walked) / STRIDE)) : 0
  return at(live.dir === 1 ? g : flipX(g), up + sway)
}

type Redraw = { tick: number; jump: number }

// One crab per window, so one Live; key it by instance if that changes.
let current: Live | undefined

const Walker: ClientModule<JsonValue, Redraw> = (raw, surface: ClientSurface<Redraw>) => {
  const props = raw as unknown as WalkerProps
  const scale = Math.max(0.5, Math.min(4, props.scale))

  if (surface.state === undefined || current === undefined) {
    const held = fresh(props.turn, props.mood)
    current = held
    surface.setState({ tick: 0, jump: 0 })
    surface.every(TICK_MS, () => {
      if (surface.isMotionReduced || surface.columns === 0) return
      if (held.jump === 0 && held.phase === 'sleep') {
        // Asleep: a slow picture, and none while the window is in the background.
        held.idle = (held.idle + 1) % DOZE
        if (held.idle !== 0 || !surface.isWindowFocused) return
        held.tick += DOZE
        hush(DOZE)
        surface.setState({ tick: held.tick, jump: 0 })
        return
      }
      advance(held, groundOf(surface), scale)
      surface.setState({ tick: held.tick, jump: held.jump })
    })
    surface.onPointer(event => {
      if (event.type !== 'down' || held.phase !== 'stroll' && held.phase !== 'sleep') return
      if (event.x < held.x || event.x >= held.x + CRAB_COLS * scale) return
      held.jump = HOP
      speech.quiet = 0
      // Woken up: grumbles, walks a few seconds, then back to sleep.
      if (held.phase === 'sleep') { held.phase = 'stroll'; held.tick = STROLL - WAKE; say('woken') } else say('click')
      surface.setState({ tick: held.tick, jump: held.jump })
    })
  }
  const live = current
  const onBox = live.x >= 0 && live.phase !== 'climb' && live.phase !== 'rise'
  if (live.turn !== props.turn) {
    // A new turn: climb on again, unless the crab is already up there.
    const x = live.x
    Object.assign(live, fresh(props.turn, props.mood))
    if (onBox) Object.assign(live, { x, phase: props.mood === 'party' || props.mood === 'oops' ? 'intro' : 'stroll' })
  }
  if (props.mood === 'work' && onBox && live.phase !== 'work') Object.assign(live, { phase: 'work', tick: 0, jump: 0, look: 0, pause: 0 })
  speech.lang = props.lang === 'ru' ? 'ru' : 'en'
  speech.talk = props.talk !== false
  if (!speech.talk) speech.left = 0
  const activity = props.activity ?? 'think'
  // A new job: sometimes a word about it.
  if (props.mood === 'work' && activity !== live.activity && live.phase === 'work') say(activity, 0.6)
  live.mood = props.mood
  live.activity = activity
  if (live.mood === 'asleep' && live.x < 0) live.x = groundOf(surface).left + 1

  const { Box, Text } = surface.elements
  const half = scale / 2
  const ground = groundOf(surface)
  const { g, left, top, zs } = frame(live, ground, scale)
  // The bubble floats over the crab, never lower than over a standing one.
  const bubbleTop = Math.max(0, Math.min(top, ground.top - CRAB_ROWS * half) - 2)
  return (
    <Box width="100%" height="100%">
      <Box position="absolute" left={left} top={top} flexDirection="column">
        {g.map((row, r) => (
          <Box key={`r${r}`} flexDirection="row">
            {row.map((color, c) => (
              <Box key={`c${c}`} width={scale} height={half} backgroundColor={color ?? undefined} />
            ))}
          </Box>
        ))}
      </Box>
      {speech.left > 0 && speech.line !== '' ? (
        <Box position="absolute" left={Math.max(0, Math.min(left, surface.columns - speech.line.length - 3))} top={bubbleTop} backgroundColor="#f1efe8" paddingX={1}>
          <Text color="#1b1b1f">{speech.line}</Text>
        </Box>
      ) : null}
      {zs.map((z, i) => (
        <Box key={`z${i}`} position="absolute" left={z.left} top={z.top}>
          <Text color={z.color}>{z.text}</Text>
        </Box>
      ))}
    </Box>
  )
}

export default Walker
