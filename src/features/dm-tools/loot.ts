/**
 * Splits a hoard of coins fairly between the heroes. Everything is counted in copper; each share is
 * paid out in as few coins as possible (gold, silver, copper — platinum and electrum are rarely
 * wanted as change), and what can't be split evenly goes to the party's purse.
 */

export const COINS = ['pp', 'gp', 'ep', 'sp', 'cp'] as const
export type Coin = (typeof COINS)[number]
export type Purse = Record<Coin, number>

export const COPPER_VALUE: Record<Coin, number> = { pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 }

/** The coins a share is paid out in, largest first. */
const CHANGE: readonly Coin[] = ['gp', 'sp', 'cp']

export const EMPTY_PURSE: Purse = { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 }

export function purseValue(purse: Purse): number {
  return COINS.reduce((sum, coin) => sum + Math.max(0, Math.floor(purse[coin] || 0)) * COPPER_VALUE[coin], 0)
}

/** Copper as gold, silver and copper coins. */
export function inCoins(copper: number): Purse {
  const purse: Purse = { ...EMPTY_PURSE }
  let rest = Math.max(0, Math.floor(copper))
  for (const coin of CHANGE) {
    purse[coin] = Math.floor(rest / COPPER_VALUE[coin])
    rest -= purse[coin] * COPPER_VALUE[coin]
  }
  return purse
}

export interface LootSplit {
  /** The whole hoard, in copper. */
  total: number
  /** What each hero gets, in copper. */
  share: number
  /** What is left over for the party's purse, in copper. */
  remainder: number
}

export function splitLoot(purse: Purse, heroes: number): LootSplit {
  const total = purseValue(purse)
  const n = Math.max(1, Math.floor(heroes) || 1)
  const share = Math.floor(total / n)
  return { total, share, remainder: total - share * n }
}
