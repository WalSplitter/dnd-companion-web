import { create } from 'zustand'
import { readStoredJson, writeStoredJson } from '../../utils/storage'
import type { ProgressClock } from './clocks'
import { EMPTY_INITIATIVE, type InitiativeState } from './initiative'
import { START_TIME, type GameTime } from './timekeeping'

const INITIATIVE_KEY = 'dnd-companion-dm-initiative'
const ENCOUNTER_KEY = 'dnd-companion-dm-encounter'
const CLOCKS_KEY = 'dnd-companion-dm-clocks'
const TIME_KEY = 'dnd-companion-dm-time'

export interface EncounterMonster {
  id: string
  name: string
  cr: string
  count: number
}

export interface EncounterPlan {
  /** One entry per hero. */
  levels: number[]
  monsters: EncounterMonster[]
}

const DEFAULT_ENCOUNTER: EncounterPlan = { levels: [3, 3, 3, 3], monsters: [] }

function isInitiativeState(value: unknown): value is InitiativeState {
  const v = value as InitiativeState | undefined
  return !!v && Array.isArray(v.combatants) && typeof v.round === 'number'
}

function isEncounterPlan(value: unknown): value is EncounterPlan {
  const v = value as EncounterPlan | undefined
  return !!v && Array.isArray(v.levels) && v.levels.every((l) => typeof l === 'number') && Array.isArray(v.monsters)
}

function isClockList(value: unknown): value is ProgressClock[] {
  return Array.isArray(value) && value.every((c: ProgressClock) => !!c && typeof c.name === 'string' && typeof c.segments === 'number' && typeof c.filled === 'number')
}

function isGameTime(value: unknown): value is GameTime {
  const v = value as GameTime | undefined
  return !!v && typeof v.minutes === 'number' && Array.isArray(v.timers)
}

interface DmState {
  initiative: InitiativeState
  encounter: EncounterPlan
  clocks: ProgressClock[]
  time: GameTime
  setInitiative: (update: (s: InitiativeState) => InitiativeState) => void
  setEncounter: (update: (s: EncounterPlan) => EncounterPlan) => void
  setClocks: (update: (s: ProgressClock[]) => ProgressClock[]) => void
  setTime: (update: (s: GameTime) => GameTime) => void
}

/**
 * The DM tools' state, remembered on this device between sessions: a fight paused at the end of
 * an evening picks up where it stopped. Not part of any vault — the DM's screen, not the campaign's.
 */
export const useDmStore = create<DmState>()((set) => {
  const storedInitiative = readStoredJson(INITIATIVE_KEY)
  const storedEncounter = readStoredJson(ENCOUNTER_KEY)
  const storedClocks = readStoredJson(CLOCKS_KEY)
  const storedTime = readStoredJson(TIME_KEY)
  return {
    initiative: isInitiativeState(storedInitiative) ? storedInitiative : EMPTY_INITIATIVE,
    encounter: isEncounterPlan(storedEncounter) ? storedEncounter : DEFAULT_ENCOUNTER,
    clocks: isClockList(storedClocks) ? storedClocks : [],
    time: isGameTime(storedTime) ? storedTime : START_TIME,
    setInitiative: (update) =>
      set((s) => {
        const initiative = update(s.initiative)
        writeStoredJson(INITIATIVE_KEY, initiative)
        return { initiative }
      }),
    setEncounter: (update) =>
      set((s) => {
        const encounter = update(s.encounter)
        writeStoredJson(ENCOUNTER_KEY, encounter)
        return { encounter }
      }),
    setClocks: (update) =>
      set((s) => {
        const clocks = update(s.clocks)
        writeStoredJson(CLOCKS_KEY, clocks)
        return { clocks }
      }),
    setTime: (update) =>
      set((s) => {
        const time = update(s.time)
        writeStoredJson(TIME_KEY, time)
        return { time }
      }),
  }
})

let counter = 0
/** A fresh id for a combatant or a monster row. */
export function newId(): string {
  counter += 1
  return `${Date.now().toString(36)}-${counter}`
}
