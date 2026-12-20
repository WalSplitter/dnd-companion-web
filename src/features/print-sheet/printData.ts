import { WORN_SLOTS, type CharacterFrontmatter, type EndeavourInventoryEntry, type InventoryEntry, type SpellFrontmatter, type VaultFile } from '../../vault/types'
import { linkDisplay, wikilinkTarget } from '../../vault/wikilinkSyntax'
import { resolveEndeavourItemLink, resolveItemLink, resolveSpellLink, type VaultIndex } from '../../vault/wikilinks'
import { isUtilitySpell } from '../spells/spellRolls'

/**
 * What the printed sheet lists, flattened from the vault: pure functions, so the paper layout in
 * `PrintSheet.tsx` only arranges what these return.
 */

/** A pool this small is drawn as tick boxes to cross out; a bigger one gets a box to write the number in. */
export const MAX_TICK_BOXES = 12

export function usesTickBoxes(max: number): boolean {
  return max > 0 && max <= MAX_TICK_BOXES
}

/** The key spells are grouped under: a tier/level, or Nimble's utility spells after every tier. */
export type SpellGroupKey = number | 'utility'

export interface PrintSpellGroup {
  key: SpellGroupKey
  spells: VaultFile<SpellFrontmatter>[]
}

/** The character's known spells that the vault has notes for, by tier (cantrips first, utility spells
 * last), alphabetical within a tier — the order of the spells tab. */
export function printSpellGroups(character: CharacterFrontmatter, index: VaultIndex): PrintSpellGroup[] {
  const groups = new Map<SpellGroupKey, VaultFile<SpellFrontmatter>[]>()
  for (const link of character.spells_known ?? []) {
    const spell = resolveSpellLink(index, link)
    if (!spell) continue
    const key: SpellGroupKey = isUtilitySpell(spell.frontmatter) ? 'utility' : spell.frontmatter.level
    if (!groups.has(key)) groups.set(key, [])
    const list = groups.get(key)!
    if (!list.some((s) => s.path === spell.path)) list.push(spell)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === 'utility' ? 1 : b === 'utility' ? -1 : a - b))
    .map(([key, spells]) => ({ key, spells: [...spells].sort((a, b) => a.frontmatter.name.localeCompare(b.frontmatter.name)) }))
}

/** Spells known by name only, without a note in the vault — still worth a line on paper. */
export function unresolvedSpells(character: CharacterFrontmatter, index: VaultIndex): string[] {
  return (character.spells_known ?? []).filter((link) => !resolveSpellLink(index, link)).map((link) => linkDisplay(link) || link)
}

export interface PrintItem {
  name: string
  quantity?: number
  /** Slots it takes (slot-grid inventory) or its weight (list inventory), already formatted by the caller. */
  slots?: number
  weight_lb?: number
}

export interface PrintItemSection {
  /** A container's name; absent for the list inventory's two fixed sections, named by `kind`. */
  title?: string
  kind: 'worn' | 'equipped' | 'carried' | 'container'
  /** Container capacity in slots, when its note gives one. */
  capacity?: number
  items: PrintItem[]
}

function listItem(entry: InventoryEntry, index: VaultIndex): PrintItem {
  if (typeof entry !== 'string') return { name: entry.name, quantity: entry.quantity, weight_lb: entry.weight_lb }
  const item = resolveItemLink(index, entry)?.frontmatter
  return { name: item?.name ?? (linkDisplay(entry) || wikilinkTarget(entry)), quantity: item?.quantity, weight_lb: item?.weight_lb }
}

/** One placed slot-grid entry; units of the same item in a container are counted as one line. */
function gridItem(entry: EndeavourInventoryEntry, index: VaultIndex): PrintItem {
  if (typeof entry === 'string') {
    const item = resolveEndeavourItemLink(index, entry)?.frontmatter
    return { name: item?.name ?? (linkDisplay(entry) || wikilinkTarget(entry)), slots: item?.plaetze }
  }
  if ('link' in entry) {
    const item = resolveEndeavourItemLink(index, entry.link)?.frontmatter
    return { name: item?.name ?? (linkDisplay(entry.link) || wikilinkTarget(entry.link)), quantity: entry.charges, slots: item?.plaetze }
  }
  return { name: entry.name, slots: entry.plaetze }
}

/** Equal lines merged: three separate torch tiles become "Torch ×3"; stacks add up their units. */
function mergeItems(items: PrintItem[]): PrintItem[] {
  const merged: PrintItem[] = []
  for (const item of items) {
    const same = merged.find((m) => m.name.toLowerCase() === item.name.toLowerCase())
    if (!same) {
      merged.push({ ...item })
      continue
    }
    same.quantity = (same.quantity ?? 1) + (item.quantity ?? 1)
    if (item.slots !== undefined) same.slots = (same.slots ?? 0) + item.slots
  }
  return merged
}

/** What the character wears (slot-grid characters): armor, shield, accessories and rings. */
function wornItems(character: CharacterFrontmatter): PrintItem[] {
  const links = [...WORN_SLOTS.map((slot) => character[slot]), ...(character.rings ?? [])]
  return links.filter((link): link is string => typeof link === 'string' && link.trim() !== '').map((link) => ({ name: linkDisplay(link) || wikilinkTarget(link) }))
}

/** The inventory as printable sections: worn gear and each container for the slot grid, else the
 * list inventory's "equipped" and "carried". Empty sections are left out. */
export function printInventory(character: CharacterFrontmatter, index: VaultIndex): PrintItemSection[] {
  if (character.endeavour_inventory) {
    const worn: PrintItemSection = { kind: 'worn', items: wornItems(character) }
    const containers = character.endeavour_inventory.containers.map((container): PrintItemSection => {
      const note = resolveEndeavourItemLink(index, container.container)?.frontmatter
      return {
        kind: 'container',
        title: note?.name ?? (linkDisplay(container.container) || wikilinkTarget(container.container)),
        capacity: note?.plaetze,
        items: mergeItems(container.items.map((entry) => gridItem(entry, index))),
      }
    })
    return [worn, ...containers].filter((section) => section.items.length > 0 || section.kind === 'container')
  }
  const sections: PrintItemSection[] = [
    { kind: 'equipped', items: (character.inventory?.equipped ?? []).map((entry) => listItem(entry, index)) },
    { kind: 'carried', items: (character.inventory?.carried ?? []).map((entry) => listItem(entry, index)) },
  ]
  return sections.filter((section) => section.items.length > 0)
}
