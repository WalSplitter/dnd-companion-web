/**
 * The DM's game clock: the time in the world, and the torches, lanterns and spells burning down
 * with it. Pure state transitions — `useDmStore` keeps the state and remembers it on the device.
 * Time is counted in whole minutes since midnight before day 1.
 */

export type TimerKind = 'torch' | 'lantern' | 'light' | 'custom'

export interface GameTimer {
  id: string
  kind: TimerKind
  /** Only for `custom`; the others take their name from the translation. */
  name?: string
  /** The game minute it runs out at. */
  endsAt: number
  /** Its full length in minutes, for the bar. */
  length: number
}

export interface GameTime {
  minutes: number
  timers: GameTimer[]
}

export const MINUTES_PER_DAY = 24 * 60

/** Day 1, 8 in the morning. */
export const START_TIME: GameTime = { minutes: 8 * 60, timers: [] }

/** How long the standard light sources last, in minutes. */
export const TIMER_LENGTH: Record<Exclude<TimerKind, 'custom'>, number> = {
  torch: 60,
  lantern: 6 * 60,
  light: 60,
}

export type DayPart = 'night' | 'dawn' | 'morning' | 'noon' | 'afternoon' | 'evening'

export interface ClockReading {
  day: number
  hours: number
  mins: number
  part: DayPart
}

export function readClock(minutes: number): ClockReading {
  const total = Math.max(0, Math.floor(minutes))
  const ofDay = total % MINUTES_PER_DAY
  const hours = Math.floor(ofDay / 60)
  return { day: Math.floor(total / MINUTES_PER_DAY) + 1, hours, mins: ofDay % 60, part: dayPart(hours) }
}

export function dayPart(hours: number): DayPart {
  if (hours < 5 || hours >= 22) return 'night'
  if (hours < 7) return 'dawn'
  if (hours < 11) return 'morning'
  if (hours < 14) return 'noon'
  if (hours < 18) return 'afternoon'
  return 'evening'
}

export function formatClock({ hours, mins }: ClockReading): string {
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

/** Moves the clock; it never runs back before the start of day 1. */
export function advanceTime(state: GameTime, minutes: number): GameTime {
  return { ...state, minutes: Math.max(0, state.minutes + minutes) }
}

/** Minutes left on a timer; 0 once it ran out. */
export function remaining(timer: GameTimer, now: number): number {
  return Math.max(0, timer.endsAt - now)
}

export function startTimer(state: GameTime, timer: Omit<GameTimer, 'endsAt'>): GameTime {
  return { ...state, timers: [...state.timers, { ...timer, endsAt: state.minutes + timer.length }] }
}

/** Drops the timers that ran out. */
export function clearExpired(state: GameTime): GameTime {
  return { ...state, timers: state.timers.filter((t) => remaining(t, state.minutes) > 0) }
}

/** "1 h 05 min", "45 min" — short, for a timer's label. */
export function formatDuration(minutes: number, units: { h: string; min: string }): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} ${units.min}`
  return m === 0 ? `${h} ${units.h}` : `${h} ${units.h} ${String(m).padStart(2, '0')} ${units.min}`
}
