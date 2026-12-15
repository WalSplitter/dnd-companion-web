/**
 * The DM's initiative tracker: who acts in which order, whose turn it is and which round it is.
 * Pure state transitions — `useDmStore` keeps the state and remembers it on the device.
 */

export interface Combatant {
  id: string
  name: string
  /** The rolled (or typed) initiative; ties keep the order they were added in. */
  initiative: number
  /** Added to a d20 when the tracker rolls initiative for this combatant. */
  bonus: number
  hp?: { current: number; max: number }
  ac?: number
  /** A player character (from the vault or added as one), as opposed to a monster or NPC. */
  hero: boolean
  /** A short free note: a condition, concentration, "hiding behind the pillar". */
  note?: string
}

export interface InitiativeState {
  combatants: Combatant[]
  /** The id of the combatant whose turn it is; undefined before the fight starts. */
  activeId?: string
  /** 1 once the fight started; 0 while it is still being set up. */
  round: number
}

export const EMPTY_INITIATIVE: InitiativeState = { combatants: [], round: 0 }

/** Highest initiative first; on a tie the higher bonus, then heroes, then whoever was added first. */
export function sortByInitiative(combatants: Combatant[]): Combatant[] {
  return combatants
    .map((c, index) => ({ c, index }))
    .sort((a, b) => b.c.initiative - a.c.initiative || b.c.bonus - a.c.bonus || Number(b.c.hero) - Number(a.c.hero) || a.index - b.index)
    .map(({ c }) => c)
}

function isDown(c: Combatant): boolean {
  return !c.hero && c.hp !== undefined && c.hp.current <= 0
}

/** Hands the turn to the next combatant in order, skipping defeated monsters (heroes at 0 HP still
 * get their death saves); wrapping around starts the next round. Starts the fight when none is running. */
export function nextTurn(state: InitiativeState): InitiativeState {
  const order = sortByInitiative(state.combatants)
  const standing = order.filter((c) => !isDown(c))
  if (standing.length === 0) return state
  if (state.activeId === undefined || state.round === 0) return { ...state, activeId: standing[0].id, round: Math.max(1, state.round) }
  const at = order.findIndex((c) => c.id === state.activeId)
  for (let step = 1; step <= order.length; step++) {
    const index = at + step
    const candidate = order[index % order.length]
    if (isDown(candidate)) continue
    return { ...state, activeId: candidate.id, round: state.round + (index >= order.length ? 1 : 0) }
  }
  return state
}

/** One step back — the inverse of `nextTurn`, for a turn passed by mistake. Never below round 1. */
export function previousTurn(state: InitiativeState): InitiativeState {
  if (state.activeId === undefined || state.round === 0) return state
  const order = sortByInitiative(state.combatants)
  const at = order.findIndex((c) => c.id === state.activeId)
  for (let step = 1; step <= order.length; step++) {
    const index = at - step
    const candidate = order[(index + order.length * 2) % order.length]
    if (isDown(candidate)) continue
    const round = state.round - (index < 0 ? 1 : 0)
    if (round < 1) return state
    return { ...state, activeId: candidate.id, round }
  }
  return state
}

/** Takes a combatant out; if it was their turn, the turn passes on to whoever would have been next. */
export function removeCombatant(state: InitiativeState, id: string): InitiativeState {
  const combatants = state.combatants.filter((c) => c.id !== id)
  if (state.activeId !== id) return { ...state, combatants }
  const order = sortByInitiative(state.combatants)
  const at = order.findIndex((c) => c.id === id)
  const following = [...order.slice(at + 1), ...order.slice(0, at)].find((c) => !isDown(c))
  return { ...state, combatants, activeId: following?.id }
}

/** Damage (positive) or healing (negative), kept between 0 and the maximum. */
export function applyHpChange(c: Combatant, amount: number): Combatant {
  if (!c.hp) return c
  return { ...c, hp: { ...c.hp, current: Math.min(c.hp.max, Math.max(0, c.hp.current - amount)) } }
}

/** Ends the fight but keeps everyone on the list, ready for the next one. */
export function resetFight(state: InitiativeState): InitiativeState {
  return { ...state, activeId: undefined, round: 0 }
}
