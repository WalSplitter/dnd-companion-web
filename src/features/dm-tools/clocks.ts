/**
 * Progress clocks: a circle cut into segments that fill as a threat, a rival's plan or the party's
 * own project moves on. When it is full, it happens.
 */

export interface ProgressClock {
  id: string
  name: string
  segments: number
  filled: number
}

export const CLOCK_SIZES = [4, 6, 8, 12] as const

/** Sets how many segments are filled, kept between 0 and the clock's size. */
export function setFilled(clock: ProgressClock, filled: number): ProgressClock {
  return { ...clock, filled: Math.min(clock.segments, Math.max(0, Math.round(filled))) }
}

/** A click on segment `index` fills up to it; a click on the last filled one takes it back. */
export function clickSegment(clock: ProgressClock, index: number): ProgressClock {
  return setFilled(clock, clock.filled === index + 1 ? index : index + 1)
}

export function isComplete(clock: ProgressClock): boolean {
  return clock.filled >= clock.segments
}
