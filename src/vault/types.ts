import type { EndeavourItemFrontmatter } from './endeavourItemTypes'

export type { EndeavourItemFrontmatter } from './endeavourItemTypes'

export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'

export const ABILITIES: { key: AbilityKey; label: string }[] = [
  { key: 'str', label: 'Strength' },
  { key: 'dex', label: 'Dexterity' },
  { key: 'con', label: 'Constitution' },
  { key: 'int', label: 'Intelligence' },
  { key: 'wis', label: 'Wisdom' },
  { key: 'cha', label: 'Charisma' },
]

export type SkillKey =
  | 'acrobatics'
  | 'animal_handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight_of_hand'
  | 'stealth'
  | 'survival'

export const SKILLS: { key: SkillKey; label: string; ability: AbilityKey }[] = [
  { key: 'athletics', label: 'Athletics', ability: 'str' },
  { key: 'acrobatics', label: 'Acrobatics', ability: 'dex' },
  { key: 'sleight_of_hand', label: 'Sleight of Hand', ability: 'dex' },
  { key: 'stealth', label: 'Stealth', ability: 'dex' },
  { key: 'arcana', label: 'Arcana', ability: 'int' },
  { key: 'history', label: 'History', ability: 'int' },
  { key: 'investigation', label: 'Investigation', ability: 'int' },
  { key: 'nature', label: 'Nature', ability: 'int' },
  { key: 'religion', label: 'Religion', ability: 'int' },
  { key: 'animal_handling', label: 'Animal Handling', ability: 'wis' },
  { key: 'insight', label: 'Insight', ability: 'wis' },
  { key: 'medicine', label: 'Medicine', ability: 'wis' },
  { key: 'perception', label: 'Perception', ability: 'wis' },
  { key: 'survival', label: 'Survival', ability: 'wis' },
  { key: 'deception', label: 'Deception', ability: 'cha' },
  { key: 'intimidation', label: 'Intimidation', ability: 'cha' },
  { key: 'performance', label: 'Performance', ability: 'cha' },
  { key: 'persuasion', label: 'Persuasion', ability: 'cha' },
]

/**
 * The real "Endeavour" campaign vault's ruleset (tagged `Regeln/Endeavour`, formerly `Regeln/Nimble`, throughout
 * `01 - Spielerbereich/Regeln/Allgemein/Attribute|Fertigkeiten|Rettungswürfe`) uses eight attributes
 * instead of the six D&D-style `abilities` above — notably splitting D&D's DEX into `bw`
 * (Beweglichkeit: dodge/initiative/acrobatics) and `ge` (Geschick: ranged attacks, finesse, precise
 * handwork), and WIS into `in` (Instinkt: perception/insight/survival) and `vs` (Verstand:
 * knowledge skills, folded in with INT-like lore). An attribute's value (-5..+5) is used directly as
 * the roll modifier — there's no D&D-style score-to-modifier conversion. Two-letter keys match the
 * vault's own abbreviations (see each attribute note's `aliases`) rather than inventing new ones.
 */
export type NimbleAttributeKey = 'st' | 'bw' | 'ko' | 'ge' | 'in' | 'vs' | 'pr' | 'en'

/** Maps any of an attribute's spellings used in the vault (`st`, `ST`, `Stärke`) to its key. */
export function parseNimbleAttributeKey(value: unknown): NimbleAttributeKey | undefined {
  if (typeof value !== 'string') return undefined
  const needle = value.trim().toLowerCase()
  return NIMBLE_ATTRIBUTES.find(({ key, label }) => key === needle || label.toLowerCase() === needle)?.key
}

export const NIMBLE_ATTRIBUTES: { key: NimbleAttributeKey; label: string }[] = [
  { key: 'st', label: 'Stärke' },
  { key: 'bw', label: 'Beweglichkeit' },
  { key: 'ko', label: 'Konstitution' },
  { key: 'ge', label: 'Geschick' },
  { key: 'in', label: 'Instinkt' },
  { key: 'vs', label: 'Verstand' },
  { key: 'pr', label: 'Präsenz' },
  { key: 'en', label: 'Entschlossenheit' },
]

/** Only six of the eight attributes back a saving throw (see `Rettungswürfe/`) — `ge` and `in` don't
 * (per their own rule notes, they're used for attacks/turn order instead). */
export const NIMBLE_SAVE_ATTRIBUTES: NimbleAttributeKey[] = ['st', 'bw', 'ko', 'vs', 'pr', 'en']

/**
 * The vault's 18 Nimble skills (`Regeln/Allgemein/Fertigkeiten/`) turn out to share the exact same
 * names as this app's own D&D-shaped `SkillKey`s — just regrouped under different governing
 * attributes (e.g. `medicine` moves from D&D's WIS to Nimble's `vs`/Verstand) — so `SkillKey` and its
 * `skill.*` i18n labels are reused as-is; only this attribute mapping is Nimble-specific.
 */
/**
 * Bridges an `AbilityKey` (still used untouched by AC/initiative/spellcasting math — see
 * `CharacterFrontmatter.nimble_attributes`'s doc comment) to its closest Nimble attribute, purely so
 * a stat that's labeled by ability (e.g. the spellcasting ability plate) can show the vault's own
 * terminology instead of a stray D&D letter on an otherwise all-Nimble sheet.
 */
export const ABILITY_TO_NIMBLE_ATTRIBUTE: Record<AbilityKey, NimbleAttributeKey> = {
  str: 'st',
  dex: 'bw',
  con: 'ko',
  int: 'vs',
  wis: 'in',
  cha: 'pr',
}

export const NIMBLE_SKILL_ATTRIBUTES: Record<SkillKey, NimbleAttributeKey> = {
  athletics: 'st',
  acrobatics: 'bw',
  sleight_of_hand: 'ge',
  stealth: 'ge',
  arcana: 'vs',
  history: 'vs',
  investigation: 'vs',
  nature: 'vs',
  religion: 'vs',
  medicine: 'vs',
  animal_handling: 'in',
  insight: 'in',
  perception: 'in',
  survival: 'in',
  deception: 'pr',
  intimidation: 'pr',
  performance: 'pr',
  persuasion: 'pr',
}

export interface CharacterClass {
  name: string
  level: number
  subclass?: string
}

export interface SpellSlotInfo {
  max: number
  used: number
}

export interface SpellcastingInfo {
  ability: AbilityKey
  slots?: Record<string, SpellSlotInfo>
  /** Endeavour rules: one mana pool instead of per-grade slots. Spells cost `mana_cost` from it, rests
   * refill it (`Feldrast` half, `Sichere Rast` all). A character normally has either this or `slots`. */
  mana?: { current: number; max: number }
  /** Nimble: the highest spell tier the character has unlocked (a Mage unlocks one every two levels,
   * tier 1 at level 2). Caps upcasting. Absent = the highest tier among the known spells. */
  max_tier?: number
}

export interface Currency {
  cp?: number
  sp?: number
  gp?: number
}

export interface FieldWriteTarget {
  /** Vault file path to patch — may differ from the character's own file (e.g. a legacy spell sheet). */
  path: string
  /** Dotted key path within that file's frontmatter, e.g. `['Gesundheit', 'TP']`. */
  keyPath: string[]
  /** How the UI's logical value maps to the raw value written to disk. 'direct' (default) writes it
   * as-is; 'invert-from-max' covers the legacy vault's *remaining*-slot counters — the UI tracks
   * "used", disk stores "remaining", so the write is `max - used`. */
  encode?: 'direct' | 'invert-from-max'
  max?: number
  /** The key is optional in the schema and may be absent from the file — writing it adds the key under
   * its (existing) parent instead of failing. */
  createIfMissing?: boolean
}

export interface CharacterWriteTargets {
  hp_current?: FieldWriteTarget
  hp_temp?: FieldWriteTarget
  resilience_current?: FieldWriteTarget
  /** Logical value written is the *remaining* hit dice count (matches `hit_dice.total - used`). */
  hit_dice_remaining?: FieldWriteTarget
  /** One target per luck pip, index-aligned with `conditions.luck_points` (length === max). */
  luck_points?: FieldWriteTarget[]
  exhaustion?: FieldWriteTarget
  /** Own schema: the file holding `conditions.active`, rewritten as a whole list. */
  conditions_active?: { path: string }
  /** Keyed by spell grade (same keys as `spellcasting.slots`). */
  spell_slots?: Record<string, FieldWriteTarget>
  /** `spellcasting.mana.current`, on whichever file owns `spellcasting`. */
  mana_current?: FieldWriteTarget
  /** `resources.<key>` on the character's own file, per `ClassResource.key`. */
  class_resources?: Record<string, FieldWriteTarget>
  /** Legacy schema only (own-schema stores this as a YAML array, not a per-key scalar). Raw value is 0|1. */
  saving_throw_proficiencies?: Record<AbilityKey, FieldWriteTarget>
  /** File that actually owns `endeavour_inventory` — the character's own file, or a linked sheet
   * (see `resolveLinkedFields` in `adapters/nativeCharacter.ts`). Absent when neither carries the field yet (a brand-new
   * character placing their first item has nowhere on disk to write it — see `setEndeavourInventory`). */
  endeavour_inventory?: { path: string }
  /** Own schema: the file owning the list inventory (`inventory.equipped`/`inventory.carried`) — the
   * character's own file, or a linked sheet that carries it. Defaults to the character's own file, so
   * a character without an inventory yet can still add its first item — see `setInventory`. */
  inventory?: { path: string }
  /** Nimble own schema: the character's own file, which holds what it has equipped (`armor:`,
   * `shield:`, `head:`, `cloak:`, `gloves:`, `belt:`, `boots:`, `necklace:`, `rings:`, `attacks:`) — see `setEquipment`. */
  equipment?: { path: string }
  /** Legacy schema: one scalar target per coin already present on disk (`Geld.GM`, ...). */
  currency?: Partial<Record<keyof Currency, FieldWriteTarget>>
  /** Own schema: the file owning the `currency` key, rewritten as a whole block (it may be a flow map
   * like `{ cp: 1, gp: 2 }` that no scalar patch can address). */
  currency_block?: { path: string }
  /** The file holding the character's `journal` (see `adapters/journal.ts`): the character's own file,
   * a linked note, or — with `create` — a `Tagebuch <Name>.md` that doesn't exist yet and is created,
   * with `create` as its text, on the first entry. */
  journal?: { path: string; create?: string }
}

export interface ConditionsInfo {
  /** Luck points currently held (not "spent") — see the vault's `Glück` rule note. `held` is the
   * per-pip source of truth (index-aligned, length === max) so a single pip can be toggled without
   * assuming the held points are contiguous; `current` is just their count, for display. */
  luck_points?: { max: number; current: number; held: boolean[] }
  exhaustion?: number
  exhaustion_max?: number
  /** Conditions of rule `Zustände` the character currently has (`conditions.active`, own schema) —
   * set at the table, e.g. in Owlbear Rodeo; read through `activeConditions`. */
  active?: string[]
  notes?: string
}

/** One class's share of a TP/RP maximum (see `resolveLevelPools` in `adapters/nativeCharacter.ts`):
 * `levels × (base + subclass + attribute)`. */
export interface LevelPoolPart {
  className: string
  /** The class level; `levels` is one higher for the starting class, whose level 1 counts twice. */
  level: number
  levels: number
  /** The class note's `BasisTP`/`BasisRP`. */
  base: number
  /** The subclass note's own `BasisTP`/`BasisRP`, 0 without one. */
  subclass: number
  /** KO for TP, half EN rounded down for RP. */
  attribute: number
}

export interface ResourcePool {
  name: string
  current: number
  max: number
}

export type WeaponKind = 'melee' | 'ranged' | 'thrown'

export interface WeaponAttack {
  name: string
  kind: WeaponKind
  /** Nimble: the attribute behind attack and damage bonus, set when the attack was derived from a
   * weapon note (see `resolveWeaponAttacks` in `adapters/weaponAttacks.ts`). */
  attribute?: NimbleAttributeKey
  attack_bonus: number
  damage_dice: string
  damage_bonus: number
  damage_type?: string
  range: string
  properties?: string[]
}

/**
 * The rules a character is played by — the one switch every rules- or display decision branches on
 * (read it through `isEndeavour` in `rules/ruleset.ts`). Set by the adapter that read the character,
 * independent of the vault format it came from:
 * - `dnd5e`: D&D 5e 2024 — six abilities, proficiency bonus, hit dice, spell slots, one long rest.
 *   The legacy campaign sheets (`adapters/legacyCharacterSheet.ts`) are always this.
 * - `endeavour`: the DM's Nimble-based rules — eight attributes, resilience, mana, evasion, three rests.
 */
export type CharacterRuleset = 'dnd5e' | 'endeavour'

export const CHARACTER_RULESETS: readonly CharacterRuleset[] = ['dnd5e', 'endeavour']

export interface CharacterFrontmatter {
  type: 'character'
  name: string
  ruleset: CharacterRuleset
  class: CharacterClass[]
  species: string
  background: string
  alignment: string
  experience: number
  abilities: Record<AbilityKey, number>
  /** D&D only — Nimble has no proficiency bonus (#9); read through `proficiencyBonus()`, 0 when absent. */
  proficiency_bonus?: number
  saving_throw_proficiencies: AbilityKey[]
  skill_proficiencies: SkillKey[]
  skill_expertise?: SkillKey[]
  /** Endeavour: derived from the worn `armor` note's `RK` (0 without armor, rule `Rüstungsklasse`) —
   * damage reduction, not a to-hit target. A value typed onto an Endeavour sheet is ignored.
   * D&D: the to-hit target; the legacy adapter derives it from the worn armor (see `legacyDefense.ts`). */
  armor_class: number
  /** D&D legacy sheets only (house rule `Schadensreduktion`): flat damage reduction from the worn
   * armor's and shield's `SR` plus `Verteidigung.Zusätzliche_SR`. Absent when it adds up to nothing. */
  damage_reduction?: number
  speed: string
  hp: { current: number; max: number; temp?: number }
  /** Resilience points (Nimble/Endeavour rules): the fast-swinging combat pool that absorbs damage
   * after temp HP and before HP, and refills on rests. Own schema only. */
  resilience?: { current: number; max: number }
  /** Derived (Endeavour): how `hp.max` and `resilience.max` were computed from the class notes, one
   * entry per class, for the tooltips on the maxima. Absent where the sheet's own `max` is kept. */
  level_pool_derivation?: { hp?: LevelPoolPart[]; resilience?: LevelPoolPart[] }
  /** Own-schema input field: a `"[[Kettenhemd]]"` wikilink to the worn armor's item note (`armor:`, or
   * `Rüstung:` like the old sheet's `Verteidigung.Rüstung`). Its `BW_cap` feeds `bw_cap` below. */
  armor?: string
  /** Own-schema input field: a `"[[Holzschild]]"` wikilink to the carried shield (`shield:`, or
   * `Schild:`). It never raises the armor class by itself — only reactively via `Blocken`. */
  shield?: string
  /** Own-schema input fields: wikilinks to worn accessories — `cloak:` (`Umhang:`/`Mantel:`),
   * `head:` (`Kopf:`/`Helm:`), `gloves:` (`Handschuhe:`), `belt:` (`Gürtel:`), `boots:`
   * (`Stiefel:`), `necklace:` (`Halskette:`/`Amulett:`) and up to two `rings:` (`Ringe:`). They take
   * no pack slots and derive nothing on the sheet (yet). */
  head?: string
  cloak?: string
  gloves?: string
  belt?: string
  boots?: string
  necklace?: string
  rings?: string[]
  /** Own-schema input field: the `attacks:` list exactly as on disk (weapon wikilinks and written-out
   * attacks), so the inventory can equip and unequip weapons; `attacks` below is derived from it. */
  attack_entries?: unknown[]
  /** Derived: the carried `shield`'s `RK`, added to the armor class for one hit by `Blocken`. */
  shield_block?: number
  /** Derived, not read from the character file: `BW_cap` of the worn `armor` (Nimble), which caps the
   * BW part of the evasion value. Absent = no armor, or armor without a cap. */
  bw_cap?: number
  /** D&D-style hit dice. Absent for Nimble characters — that ruleset has none; HP/RP per level come
   * from the class notes' `BasisTP`/`BasisRP` instead (see `resolveLevelPools` in `adapters/nativeCharacter.ts`). */
  hit_dice?: { die: string; total: number; used?: number }
  senses?: { darkvision?: string; blindsight?: string; tremorsense?: string; truesight?: string }
  languages?: string[]
  tool_proficiencies?: string[]
  /**
   * Entries are usually `[[Item Name]]` wikilinks resolved against `type: item` vault files.
   * Adapters for vault formats without per-item files (see `adapters/`) may instead emit
   * inline items with the data already attached, skipping wikilink resolution entirely.
   */
  inventory?: { equipped?: InventoryEntry[]; carried?: InventoryEntry[] }
  /** Slot-grid inventory (new "Endeavour" container/`Plaetze` system) — see
   * `EndeavourContainerSlotAssignment`. Present only for characters using that system; absent
   * everywhere else, in which case the UI falls back to `inventory` above. */
  endeavour_inventory?: { containers: EndeavourContainerSlotAssignment[] }
  currency?: Currency
  spellcasting?: SpellcastingInfo
  spells_known?: string[]
  features?: CharacterFeature[]
  /**
   * Endeavour attributes/skills (see `NIMBLE_ATTRIBUTES`/`NIMBLE_SKILL_ATTRIBUTES`), read when
   * `ruleset` is `endeavour` instead of the D&D-shaped `abilities`/`skill_proficiencies`: the Ability
   * Scores/Skills/Saving Throws cards render these, and initiative and spell DC/attack are computed
   * from them (see `rules/endeavour.ts`). Plain data — whether they apply is `ruleset`'s call.
   */
  nimble_attributes?: Record<NimbleAttributeKey, number>
  nimble_skills?: Partial<Record<SkillKey, number>>
  /** Derived, not read from the character file: the union of `Kernattribute` declared on the notes
   * named like the character's classes (see `resolveClassPrimaryAttributes`). Every other attribute
   * counts as secondary. Absent when no class note declares any — the UI then shows no distinction. */
  nimble_primary_attributes?: NimbleAttributeKey[]
  /** Derived from the class note's `Rettungswürfe.Vorteil`/`.Nachteil`: saves the class rolls with
   * advantage or disadvantage by default; a multiclass character uses its highest-level class's (see
   * `resolveClassSaveModes`). Absent = none declared. */
  nimble_save_modes?: Partial<Record<NimbleAttributeKey, 'advantage' | 'disadvantage'>>
  /** Display names of the weapon and armor groups the character is trained with — from the class
   * notes' `Übung.Waffen`/`.Rüstungen` (Endeavour) or the legacy sheet's own `Übung` block (D&D).
   * Absent when neither declares any. */
  class_proficiencies?: { weapons: string[]; armor: string[] }
  /** Own-schema input field: a `"[[Name.jpg]]"` wikilink to a portrait attachment, resolved into
   * `portrait_url` below by `buildVault` (`parseFrontmatter.ts`). Not itself read by the UI. */
  portrait?: string
  /**
   * Own-schema input field: free-text narrative shown by the "About" card. The own schema's
   * markdown body is written to be read in Obsidian (title, vitals tables, an embedded portrait, a
   * dev-note callout, ...) and duplicates data the sheet already renders structurally, so it isn't
   * fit to show as-is — this field is the one piece of that body actually worth surfacing. Legacy
   * vault characters have no such field; the "About" card falls back to their (already short) raw
   * body instead (see `CharacterSheetPage.tsx`).
   */
  backstory?: string
  /** Derived (`resolveBiography`): personality, ideals, bonds, flaws and appearance for the
   * "Biography" tab — read from either the own schema or the older German sheet blocks. */
  biography?: CharacterBiography
  /** The player's session notes, oldest first — see `adapters/journal.ts`. */
  journal?: JournalEntry[]
  /** Object/data URL for a portrait image, resolved from a vault-relative wikilink/attachment reference. */
  portrait_url?: string
  /** Optional lineup rank (`front`/`middle`/`back`, or `vorne`/`mitte`/`hinten`) overriding the class
   * default — see `formationRank`. Kept loose since it's read straight from the frontmatter. */
  formation?: unknown
  conditions?: ConditionsInfo
  /** Per-class resource pools beyond spell slots (e.g. a Sorcerer's sorcery points). */
  resource_pools?: ResourcePool[]
  /** Derived, not read as-is: Endeavour class resources such as the monk's Ki (see
   * `rules/endeavourClasses.ts`), unlocked by class level. `current` comes from `resources.<key>` on the
   * character's file; absent there means full. */
  class_resources?: ClassResource[]
  /** Own schema: written-out attacks, or — for Nimble characters — `"[[Waffe]]"` links to weapon notes,
   * resolved into full attacks by `resolveWeaponAttacks` (`adapters/weaponAttacks.ts`). */
  attacks?: WeaponAttack[]
  /** Persistence metadata (not display data) for write-back — see `writeback/`. Absent for a field
   * means it's read-only: no known single vault location to patch. */
  _write?: CharacterWriteTargets
}

/** What a journal entry is about — each gets its own color and icon in the journal. */
export const JOURNAL_KINDS = ['note', 'quest', 'npc', 'place', 'loot', 'lore'] as const
export type JournalKind = (typeof JOURNAL_KINDS)[number]

/**
 * One note in a character's journal (own schema, `journal:` list). Its text stays in whatever language
 * the player wrote it in; only the labels around it are translated.
 */
export interface JournalEntry {
  /** Runtime-only, for keys and edits — never written to the vault. */
  id: string
  kind: JournalKind
  /** Markdown; may hold `[[Wikilinks]]`. */
  text: string
  title?: string
  /** Session number the note was taken in. */
  session?: number
  /** `YYYY-MM-DD`. */
  date?: string
  /** Kept at the top of the journal. */
  pinned?: boolean
  /** A quest that's been completed. */
  done?: boolean
  /** Campaign journal only (`for:`): the characters the DM wrote this for; absent = the whole party. */
  audience?: string[]
  /** Runtime-only: a read-only entry from the campaign journal, shown in a character's journal. */
  fromCampaign?: boolean
}

/**
 * The DM's journal for the whole party (see `adapters/campaignJournal.ts`): one note on the campaign
 * level, written only by the DM and shown read-only to everyone else.
 */
export interface CampaignJournal {
  /** The note holding it — or, with `create`, where it is created (with `create` as its text) on the first entry. */
  path: string
  create?: string
  /** The campaign's name, from the note's `title:` (else the app's default label). */
  title?: string
  /** GitHub logins allowed to write it (`dm:`). Empty: nobody has claimed it yet. */
  dms: string[]
  /** The party's Owlbear Rodeo room (`owlbear:`) — an http(s) link anyone in the party may change. */
  owlbear?: string
  /** Oldest first, like a character's journal. */
  entries: JournalEntry[]
}

/** When a feature is used (`Einsatz` on a `#Merkmal` note): `[[Aktion]]`, `[[Reaktion]]`, or
 * `Passiv`/absent. Nimble has no bonus actions, so `[[Bonusaktion]]` counts as an action. */
/** Appearance fields the "Biography" tab labels itself; anything else keeps the note's own key. */
export type AppearanceKey = 'gender' | 'age' | 'size' | 'height' | 'weight' | 'eyes' | 'hair' | 'skin'

/** A character's roleplay details — every part optional (see `resolveBiography`). */
export interface CharacterBiography {
  personality?: string[]
  ideals?: string
  bonds?: string
  flaws?: string
  /** Appearance as labelled fields (`key` is an `AppearanceKey` or the note's own key)… */
  appearance?: { key: string; value: string }[]
  /** …or as one free text, for a simplified sheet. */
  appearance_text?: string
  /** Story hooks handed to the DM ("Knife Theory", see `resolveKnives`), in the note's order. */
  knives?: Knife[]
}

/** The kinds of knife from the Knife Theory write-up — what a hook is about. */
export type KnifeKind =
  | 'person'
  | 'trauma'
  | 'mystery'
  | 'enemy'
  | 'obligation'
  | 'failure'
  | 'crime'
  | 'accused'
  | 'prejudice'
  | 'heirloom'
  | 'secret'

/** Where a knife stands in the campaign: still waiting, in play right now, or resolved. */
export type KnifeState = 'sheathed' | 'drawn' | 'healed'

/** One knife: a short backstory hook the DM may turn against the character. */
export interface Knife {
  /** Absent for a plain-text knife or an unknown `kind:`. */
  kind?: KnifeKind
  title?: string
  text: string
  /** The player's own note on playing it in character (else the panel offers the kind's tip). */
  play?: string
  state: KnifeState
}

export type FeatureUsage = 'action' | 'reaction' | 'passive'

/** How much of a pool a rest restores: all of it, half the max (rounded up), or a flat amount. */
export type ResourceRecovery = 'all' | 'half' | number

export interface ClassResource {
  /** Key under the character's `resources:` (`ki`). */
  key: string
  name: string
  current: number
  max: number
  recovery: Partial<Record<'breather' | 'field' | 'safe', ResourceRecovery>>
}

/** What using a feature costs, read from its note's `Einsatz` (`"1 [[Aktionspunkte|AP]], 1 [[Ki|Kipunkt]]"`). */
export interface FeatureCost {
  ap?: number
  /** A class resource (`ClassResource.key`) and how much of it. */
  resource?: { key: string; name: string; amount: number }
}

export interface CharacterFeature {
  name: string
  source?: string
  description?: string
  /** Absent = passive. */
  usage?: FeatureUsage
  cost?: FeatureCost
}

/** A vault-file wikilink (`"[[Name]]"`, resolved against `type: item` files) or an inline item with data already attached. */
export type InventoryEntry = string | InlineItem

export interface InlineItem {
  name: string
  quantity?: number
  weight_lb?: number
  /** Set only when the value actually came from a `count{n}`/`gewicht{n}` frontmatter fallback
   * field (Meta-Bind-style sheets) rather than a literal number typed into the table cell. */
  _write?: { quantity?: FieldWriteTarget; weight_lb?: FieldWriteTarget }
}

/** One equipped container (a backpack/`Gepäck` or a belt pouch/`Schnellzugriff`, see `Inventar.md`)
 * and what's placed inside it, for the new slot-grid inventory UI — see
 * `src/features/inventory/components/EndeavourInventoryGrid.tsx`. Kept separate from `inventory`
 * above (that field stays wikilink-list based, used by the native/legacy schemas); this shape is
 * additive and only populated by characters using the Endeavour container/`Plaetze` system. */
export interface EndeavourContainerSlotAssignment {
  /** Wikilink to the equipped container item, e.g. `"[[Rucksack (Groß)]]"`. */
  container: string
  /** The items placed inside, in grid fill order (row-major, see `grid.ts`). */
  items: EndeavourInventoryEntry[]
}

/** The equipment slots that hold exactly one item (a wikilink each, on the character's own note). */
export const WORN_SLOTS = ['armor', 'shield', 'head', 'cloak', 'gloves', 'belt', 'boots', 'necklace'] as const

export type WornSlot = (typeof WORN_SLOTS)[number]

/**
 * One equip/unequip step from the inventory: what changes on the character's own file (`armor`/
 * `shield`: `undefined` = unchanged, `null` = taken off; `attack_entries`: the new `attacks:` list)
 * and the inventory's new containers. The two live in different notes, so they are two writes;
 * `first` names the side that gains the item, written first so a failed second write leaves a
 * duplicate rather than a lost item.
 */
export interface EquipmentChange {
  armor?: string | null
  shield?: string | null
  head?: string | null
  cloak?: string | null
  gloves?: string | null
  belt?: string | null
  boots?: string | null
  necklace?: string | null
  /** The whole `rings:` list (an empty list deletes it). */
  rings?: string[]
  attack_entries?: unknown[]
  containers?: EndeavourContainerSlotAssignment[]
  first: 'character' | 'inventory'
}

/** A wikilink to a vault item note, a player-created temporary item (see `EndeavourCustomItem`), or a
 * placed stack of a consumable item that tracks remaining uses (see `EndeavourStackEntry`). */
export type EndeavourInventoryEntry = string | EndeavourCustomItem | EndeavourStackEntry

/**
 * A placed vault-item wikilink whose note tracks per-stack uses (`Stapelgroesse` — e.g. 4 torches
 * sharing one slot, used up one by one; see `EndeavourItemBase.stack_size`). Kept distinct from the
 * plain wikilink string above so the vast majority of non-stackable items never carry an unused
 * counter. `charges` starts at the item's `stack_size` when placed and is then adjusted independently
 * per tile — never re-derived from `stack_size` afterward, so a partially-used stack survives reloads.
 */
export interface EndeavourStackEntry {
  link: string
  charges: number
}

/**
 * Fallback for gear picked up spontaneously in a session that the DM hasn't written an item note for
 * yet: stored inline on the character sheet only (name + slot cost) — deliberately never turned into
 * a markdown page automatically, to avoid duplicates/wrong entries in the vault. The DM later
 * replaces it with a real `[[Wikilink]]` entry once an actual item page exists. Each unit is its own
 * entry (no quantity field), matching how vault items are placed one tile per unit.
 */
export interface EndeavourCustomItem {
  name: string
  plaetze: number
}

export interface ItemFrontmatter {
  type: 'item'
  name: string
  category?: string
  weight_lb?: number
  quantity?: number
  value?: Currency
  properties?: string[]
}

export interface SpellDamageScaling {
  at_level: number
  dice: string
}

export type SpellTargetKind = 'single' | 'aoe' | 'self' | 'special'

export interface SpellFrontmatter {
  type: 'spell'
  name: string
  level: number
  school: string
  casting_time: string
  range: string
  components: string[]
  duration: string
  classes?: string[]
  damage?: string
  damage_scaling?: SpellDamageScaling[]
  damage_type?: string
  target?: string
  save_ability?: AbilityKey
  concentration?: boolean
  ritual?: boolean
  scalable?: boolean
  spell_type?: string
  /** Mana the spell costs to cast. Absent = its tier (Nimble: "a spell's mana cost equals its tier",
   * cantrips and utility spells are free). Only used when the character has a mana pool. */
  mana_cost?: number
  /** Action points (AP) the casting takes, e.g. 2 for "2 Actions". */
  actions?: number
  /** Nimble's target line: single target, area of effect, the caster, or something special. */
  target_kind?: SpellTargetKind
  /** Cast as a reaction (Nimble "Reaction: When attacked …"). */
  reaction?: boolean
  /** The damage ignores armor (in Endeavour armor reduces incoming damage, see `Rüstungsklasse`). */
  ignores_armor?: boolean
  /** Nimble utility spell: no tier, no mana, listed apart from the combat spells. */
  utility?: boolean
  /** Cantrip scaling as written, e.g. "+1d12 alle 5 Stufen". The rolled dice come from `damage_scaling`. */
  high_levels?: string
  /** What casting at a higher tier adds, as written, e.g. "+1d12 Schaden, +1 Schattendiener". */
  upcast?: string
  /** The rollable part of `upcast`, added once per tier above the spell's own, e.g. "+1d12" or "+10".
   * May use KEY/LVL like `damage`. */
  upcast_damage?: string
  /** Whether the caster makes a spell attack roll. Absent = guessed: damage without a save means an
   * attack. `false` marks spells that always hit (e.g. Magisches Geschoss). */
  attack_roll?: boolean
}

export type VaultFrontmatter = CharacterFrontmatter | ItemFrontmatter | SpellFrontmatter

export interface VaultFile<T = VaultFrontmatter> {
  path: string
  frontmatter: T
  body: string
}

export interface VaultSourceFile {
  path: string
  content: string
}

/** Filename (lowercase) -> displayable URL (object URL or data URL), for resolving attachment
 * references like a character's `Bild: "[[Portrait.jpg]]"` field. */
export type ImageAssets = Map<string, string>

/** A vault markdown file that doesn't match any structured schema (rule pages, class/feature lore,
 * etc.) — kept only so `[[Wikilink]]`s pointing at it can still resolve to *something* in the UI. */
export interface VaultNote {
  path: string
  name: string
  body: string
}

export interface Vault {
  characters: VaultFile<CharacterFrontmatter>[]
  items: VaultFile<ItemFrontmatter>[]
  spells: VaultFile<SpellFrontmatter>[]
  notes: VaultNote[]
  /** Items detected via the experimental "Endeavour" vault tag scheme (`Gegenstand/Waffe/...`) —
   * see `adapters/endeavourItem.ts`. Kept separate from `items` (the native `type: item` schema)
   * rather than merged in; see that module's doc comment for why. */
  endeavourItems: VaultFile<EndeavourItemFrontmatter>[]
  /** The DM's campaign journal — always set by `buildVault` (to a note still to be created, if need be). */
  campaign?: CampaignJournal
}
