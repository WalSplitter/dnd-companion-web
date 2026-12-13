import { weaponFormFromName, type EndeavourWeaponForm } from '../../vault/adapters/endeavourItem'
import type { CharacterFrontmatter } from '../../vault/types'
import { wikilinkTarget } from '../../vault/wikilinkSyntax'
import { resolveEndeavourItemLink, type VaultIndex } from '../../vault/wikilinks'
import { equippedWeapons } from '../inventory/equipment'

/** One piece of gear shown floating beside the living portrait. */
export interface PortraitGear {
  kind: 'weapon' | 'shield'
  name: string
  /** A weapon's form, for its icon (sword when unknown). */
  form?: EndeavourWeaponForm
}

/** At most this many weapons float beside the portrait — a main hand and an off hand. */
export const MAX_WEAPONS = 2

/**
 * What the character has equipped, as the living portrait shows it: the weapons in hand (the
 * equipped weapon notes; for a sheet without them, its written-out attacks) and the shield. Follows
 * the sheet: equip something in the inventory and it appears here.
 */
export function portraitGear(character: CharacterFrontmatter, index: VaultIndex | null): PortraitGear[] {
  const gear: PortraitGear[] = []
  const linked = equippedWeapons(character)
  if (linked.length > 0) {
    for (const { link } of linked.slice(0, MAX_WEAPONS)) {
      const item = index ? resolveEndeavourItemLink(index, link) : undefined
      const name = item?.frontmatter.name ?? wikilinkTarget(link)
      gear.push({ kind: 'weapon', name, form: (item && 'form' in item.frontmatter ? item.frontmatter.form : undefined) ?? weaponFormFromName(name) })
    }
  } else {
    // Written-out attacks: only the ones that look like weapons, not "Unarmed strike" or spells.
    const seen = new Set<string>()
    for (const attack of character.attacks ?? []) {
      const form = weaponFormFromName(attack.name)
      if (!form || seen.has(attack.name)) continue
      seen.add(attack.name)
      gear.push({ kind: 'weapon', name: attack.name, form })
      if (gear.length >= MAX_WEAPONS) break
    }
  }
  if (character.shield?.trim()) {
    const item = index ? resolveEndeavourItemLink(index, character.shield) : undefined
    gear.push({ kind: 'shield', name: item?.frontmatter.name ?? wikilinkTarget(character.shield) })
  }
  return gear
}
