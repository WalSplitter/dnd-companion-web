import { describe, expect, it } from 'vitest'
import { budgetFill, clampLevel, partyBudget, rateEncounter, xpForChallenge } from './encounter'

describe('encounter balance', () => {
  it('adds up the per-character budget', () => {
    expect(partyBudget([1, 1, 1, 1])).toEqual({ low: 200, moderate: 300, high: 400 })
    expect(partyBudget([5, 3])).toEqual({ low: 650, moderate: 975, high: 1500 })
  })

  it('knows the XP of a challenge rating', () => {
    expect(xpForChallenge('1/4')).toBe(50)
    expect(xpForChallenge('5')).toBe(1800)
    expect(xpForChallenge('30')).toBe(155000)
    expect(xpForChallenge('nope')).toBe(0)
  })

  it('rates an encounter against the budget', () => {
    const budget = partyBudget([3, 3, 3, 3]) // 600 / 900 / 1600
    expect(rateEncounter(0, budget)).toBe('trivial')
    expect(rateEncounter(200, budget)).toBe('trivial')
    expect(rateEncounter(600, budget)).toBe('low')
    expect(rateEncounter(900, budget)).toBe('moderate')
    expect(rateEncounter(1600, budget)).toBe('high')
    expect(rateEncounter(2401, budget)).toBe('deadly')
    expect(rateEncounter(500, partyBudget([]))).toBe('trivial')
  })

  it('fills the bar up to half again the high budget', () => {
    const budget = partyBudget([1, 1, 1, 1])
    expect(budgetFill(400, budget)).toBeCloseTo(2 / 3)
    expect(budgetFill(10_000, budget)).toBe(1)
  })

  it('clamps levels to 1–20', () => {
    expect([clampLevel(0), clampLevel(25), clampLevel(Number.NaN)]).toEqual([1, 20, 1])
  })
})
