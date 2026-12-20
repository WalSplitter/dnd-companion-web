import { describe, expect, it } from 'vitest'
import { clickSegment, isComplete, setFilled, type ProgressClock } from './clocks'
import { inCoins, splitLoot } from './loot'
import { advanceTime, clearExpired, formatClock, formatDuration, readClock, remaining, START_TIME, startTimer } from './timekeeping'

describe('game clock', () => {
  it('reads day, time and part of the day', () => {
    expect(readClock(8 * 60)).toEqual({ day: 1, hours: 8, mins: 0, part: 'morning' })
    const late = readClock(24 * 60 + 23 * 60 + 5)
    expect(late.day).toBe(2)
    expect(formatClock(late)).toBe('23:05')
    expect(late.part).toBe('night')
  })

  it('never runs back before day 1', () => {
    expect(advanceTime(START_TIME, -10_000).minutes).toBe(0)
  })

  it('burns timers down with the clock and clears the spent ones', () => {
    let s = startTimer(START_TIME, { id: 't', kind: 'torch', length: 60 })
    s = startTimer(s, { id: 'l', kind: 'lantern', length: 360 })
    s = advanceTime(s, 75)
    expect(remaining(s.timers[0], s.minutes)).toBe(0)
    expect(remaining(s.timers[1], s.minutes)).toBe(285)
    expect(clearExpired(s).timers.map((t) => t.id)).toEqual(['l'])
  })

  it('formats durations', () => {
    const units = { h: 'h', min: 'min' }
    expect(formatDuration(45, units)).toBe('45 min')
    expect(formatDuration(120, units)).toBe('2 h')
    expect(formatDuration(65, units)).toBe('1 h 05 min')
  })
})

describe('loot splitter', () => {
  it('splits evenly and keeps the remainder for the purse', () => {
    const split = splitLoot({ pp: 1, gp: 10, ep: 2, sp: 5, cp: 3 }, 4)
    expect(split.total).toBe(1000 + 1000 + 100 + 50 + 3)
    expect(split.share).toBe(538)
    expect(split.remainder).toBe(1)
    expect(inCoins(split.share)).toEqual({ pp: 0, gp: 5, ep: 0, sp: 3, cp: 8 })
  })

  it('treats a party of zero as one hero', () => {
    expect(splitLoot({ pp: 0, gp: 3, ep: 0, sp: 0, cp: 0 }, 0).share).toBe(300)
  })
})

describe('progress clocks', () => {
  const clock: ProgressClock = { id: 'c', name: 'Cult ritual', segments: 6, filled: 2 }

  it('fills up to the clicked segment, or takes the last one back', () => {
    expect(clickSegment(clock, 4).filled).toBe(5)
    expect(clickSegment(clock, 1).filled).toBe(1)
  })

  it('stays within its size', () => {
    expect(setFilled(clock, 9).filled).toBe(6)
    expect(isComplete(setFilled(clock, 9))).toBe(true)
    expect(setFilled(clock, -1).filled).toBe(0)
  })
})
