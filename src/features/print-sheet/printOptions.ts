import { useState } from 'react'
import { readStored, writeStored } from '../../utils/storage'

/** What goes on the printed sheet. The core page (attributes, skills, combat, attacks) is always there. */
export interface PrintOptions {
  /** Write the current values (HP, spent slots, mana, coins …) into the boxes; else leave them blank for a pencil. */
  prefill: boolean
  portrait: boolean
  features: boolean
  spells: boolean
  /** Each spell's full text under its line, not just the line. */
  spellText: boolean
  inventory: boolean
  biography: boolean
  /** A lined page for notes at the table. */
  notes: boolean
}

export const DEFAULT_PRINT_OPTIONS: PrintOptions = {
  prefill: true,
  portrait: true,
  features: true,
  spells: true,
  spellText: false,
  inventory: true,
  biography: false,
  notes: true,
}

export const PRINT_OPTION_KEYS = Object.keys(DEFAULT_PRINT_OPTIONS) as (keyof PrintOptions)[]

const STORAGE_KEY = 'dnd-companion-print-options'

/** Stored options over the defaults; anything unreadable or unknown falls back to the default. */
export function parsePrintOptions(raw: string | null | undefined): PrintOptions {
  const options = { ...DEFAULT_PRINT_OPTIONS }
  if (!raw) return options
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return options
    for (const key of PRINT_OPTION_KEYS) {
      const value = (parsed as Record<string, unknown>)[key]
      if (typeof value === 'boolean') options[key] = value
    }
  } catch {
    // Keep the defaults.
  }
  return options
}

/** The print options, remembered per device. */
export function usePrintOptions(): [PrintOptions, (next: PrintOptions) => void] {
  const [options, setOptionsState] = useState(() => parsePrintOptions(readStored(STORAGE_KEY)))
  const setOptions = (next: PrintOptions) => {
    setOptionsState(next)
    writeStored(STORAGE_KEY, JSON.stringify(next))
  }
  return [options, setOptions]
}
