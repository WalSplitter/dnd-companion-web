import { describe, expect, it } from 'vitest'
import { applyHpChange, nextTurn, previousTurn, removeCombatant, resetFight, sortByInitiative, type Combatant, type InitiativeState } from './initiative'

const c = (id: string, initiative: number, extra: Partial<Combatant> = {}): Combatant => ({ id, name: id, initiative, bonus: 0, hero: false, ...extra })

describe('sortByInitiative', () => {
  it('puts the highest initiative first and breaks ties by bonus, then heroes, then order added', () => {
    const order = sortByInitiative([c('a', 10), c('b', 15), c('c', 10, { bonus: 2 }), c('d', 10, { hero: true }), c('e', 10)])
    expect(order.map((x) => x.id)).toEqual(['b', 'c', 'd', 'a', 'e'])
  })
})

describe('nextTurn / previousTurn', () => {
  const fight: InitiativeState = { combatants: [c('slow', 5), c('fast', 18), c('mid', 12)], round: 0 }

  it('starts the fight with the fastest combatant in round 1', () => {
    expect(nextTurn(fight)).toMatchObject({ activeId: 'fast', round: 1 })
  })

  it('wraps around into the next round', () => {
    let s = nextTurn(fight)
    s = nextTurn(nextTurn(s))
    expect(s).toMatchObject({ activeId: 'slow', round: 1 })
    expect(nextTurn(s)).toMatchObject({ activeId: 'fast', round: 2 })
  })

  it('skips defeated monsters but not fallen heroes', () => {
    const s: InitiativeState = {
      combatants: [c('fast', 18), c('dead', 12, { hp: { current: 0, max: 7 } }), c('hero', 10, { hero: true, hp: { current: 0, max: 20 } })],
      activeId: 'fast',
      round: 1,
    }
    expect(nextTurn(s).activeId).toBe('hero')
  })

  it('steps back, into the previous round, but never before round 1', () => {
    const s = nextTurn(nextTurn(nextTurn(nextTurn(fight))))
    expect(s).toMatchObject({ activeId: 'fast', round: 2 })
    expect(previousTurn(s)).toMatchObject({ activeId: 'slow', round: 1 })
    expect(previousTurn(nextTurn(fight))).toMatchObject({ activeId: 'fast', round: 1 })
  })
})

describe('removeCombatant', () => {
  it('passes the turn on when the active combatant leaves', () => {
    const s: InitiativeState = { combatants: [c('a', 18), c('b', 12), c('c', 5)], activeId: 'b', round: 2 }
    expect(removeCombatant(s, 'b')).toMatchObject({ activeId: 'c', round: 2 })
    expect(removeCombatant(s, 'a').activeId).toBe('b')
  })
})

describe('applyHpChange', () => {
  it('keeps hit points between 0 and the maximum', () => {
    const goblin = c('g', 0, { hp: { current: 5, max: 7 } })
    expect(applyHpChange(goblin, 9).hp).toEqual({ current: 0, max: 7 })
    expect(applyHpChange(goblin, -10).hp).toEqual({ current: 7, max: 7 })
  })
})

it('resetFight keeps the combatants', () => {
  expect(resetFight({ combatants: [c('a', 1)], activeId: 'a', round: 3 })).toEqual({ combatants: [c('a', 1)], activeId: undefined, round: 0 })
})
