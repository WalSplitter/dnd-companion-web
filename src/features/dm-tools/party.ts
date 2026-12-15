import { characterSkillBonus, initiativeBonus } from '../../rules/deriveStats'
import { isEndeavour } from '../../rules/ruleset'
import type { CharacterFrontmatter } from '../../vault/types'
import type { Combatant } from './initiative'

/** The character's total level over all classes, at least 1. */
export function characterLevel(c: CharacterFrontmatter): number {
  return Math.max(1, c.class.reduce((sum, cls) => sum + (cls.level || 0), 0))
}

/** A hero from the open vault as a combatant, initiative not yet rolled. Endeavour's armor value is
 * damage reduction, not a target to hit, so only D&D characters bring an AC. */
export function heroCombatant(c: CharacterFrontmatter, id: string): Combatant {
  return {
    id,
    name: c.name,
    initiative: 0,
    bonus: initiativeBonus(c),
    hp: { current: c.hp.current, max: c.hp.max },
    ac: isEndeavour(c) ? undefined : c.armor_class,
    hero: true,
  }
}

export function perceptionBonus(c: CharacterFrontmatter): number {
  return characterSkillBonus(c, 'perception')
}
