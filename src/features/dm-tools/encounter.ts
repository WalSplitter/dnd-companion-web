/**
 * Encounter balance after the D&D 2024 Dungeon Master's Guide: every character adds an XP budget
 * by level for a low, moderate or high difficulty encounter, and the monsters' XP is weighed
 * against the sum. A rule of thumb for the DM, not one of the vault's own rules.
 */

export type Difficulty = 'trivial' | 'low' | 'moderate' | 'high' | 'deadly'

/** XP budget per character by level (index 0 = level 1): low, moderate, high. */
const BUDGET: readonly (readonly [number, number, number])[] = [
  [50, 75, 100],
  [100, 150, 200],
  [150, 225, 400],
  [250, 375, 500],
  [500, 750, 1100],
  [600, 1000, 1400],
  [750, 1300, 1700],
  [1000, 1700, 2100],
  [1300, 2000, 2600],
  [1600, 2300, 3100],
  [1900, 2900, 4100],
  [2200, 3700, 4700],
  [2600, 4200, 5400],
  [2900, 4900, 6200],
  [3300, 5400, 7800],
  [3800, 6100, 9800],
  [4500, 7200, 11700],
  [5000, 8700, 14200],
  [5500, 10700, 17200],
  [6400, 13200, 22000],
]

/** Challenge ratings and the XP a monster of that rating is worth. */
export const CHALLENGE_RATINGS: readonly { cr: string; xp: number }[] = [
  { cr: '0', xp: 10 },
  { cr: '1/8', xp: 25 },
  { cr: '1/4', xp: 50 },
  { cr: '1/2', xp: 100 },
  ...[200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000, 11500, 13000, 15000, 18000, 20000, 22000, 25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000, 120000, 135000, 155000].map(
    (xp, i) => ({ cr: String(i + 1), xp }),
  ),
]

export function xpForChallenge(cr: string): number {
  return CHALLENGE_RATINGS.find((r) => r.cr === cr)?.xp ?? 0
}

export function clampLevel(level: number): number {
  return Math.min(20, Math.max(1, Math.round(level) || 1))
}

export interface PartyBudget {
  low: number
  moderate: number
  high: number
}

export function partyBudget(levels: number[]): PartyBudget {
  return levels.reduce<PartyBudget>(
    (sum, level) => {
      const [low, moderate, high] = BUDGET[clampLevel(level) - 1]
      return { low: sum.low + low, moderate: sum.moderate + moderate, high: sum.high + high }
    },
    { low: 0, moderate: 0, high: 0 },
  )
}

/** Where an encounter worth `xp` lands: below the low budget it barely scratches the party, above
 * the high one (by half again) it may well kill someone. */
export function rateEncounter(xp: number, budget: PartyBudget): Difficulty {
  if (budget.high === 0 || xp <= 0) return 'trivial'
  if (xp < budget.low * 0.5) return 'trivial'
  if (xp <= budget.low) return 'low'
  if (xp <= budget.moderate) return 'moderate'
  if (xp <= budget.high * 1.5) return 'high'
  return 'deadly'
}

/** How full the bar is: the high budget sits at two thirds, so "deadly" still has room to show. */
export function budgetFill(xp: number, budget: PartyBudget): number {
  if (budget.high === 0) return 0
  return Math.min(1, xp / (budget.high * 1.5))
}
