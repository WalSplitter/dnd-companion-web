import { useState, type ReactNode } from 'react'
import { useI18n, useT, type TranslationKey } from '../../i18n/useI18n'
import { renderObsidianBody, renderObsidianLine } from '../../components/obsidian/renderObsidian'
import { VaultIndexProvider } from '../../components/obsidian/VaultIndexContext'
import { activeConditions } from '../../rules/conditions'
import {
  abilityAbbreviation,
  characterSkillBonus,
  classSummary,
  exhaustionLevel,
  formatModifier,
  initiativeBonus,
  isSkillTrained,
  movementSquares,
  passivePerception,
  proficiencyBonus,
  spellAttackBonus,
  spellSaveDC,
  totalCharacterLevel,
} from '../../rules/deriveStats'
import { abilityModifier, isSavingThrowProficient, savingThrowBonus, skillProficiencyLevel } from '../../rules/dnd5e'
import { evasionValue, nimbleAttributeValue, nimbleInitiative, nimbleSkillValue } from '../../rules/endeavour'
import { isEndeavour } from '../../rules/ruleset'
import { maxExhaustion, resiliencePool } from '../../rules/vitals'
import {
  ABILITIES,
  NIMBLE_ATTRIBUTES,
  NIMBLE_SAVE_ATTRIBUTES,
  NIMBLE_SKILL_ATTRIBUTES,
  SKILLS,
  type CharacterFeature,
  type CharacterFrontmatter,
  type FeatureUsage,
  type SpellFrontmatter,
} from '../../vault/types'
import { linkDisplay } from '../../vault/wikilinkSyntax'
import type { VaultIndex } from '../../vault/wikilinks'
import { appearanceLabel } from '../character-sheet/appearanceLabels'
import { highestTier, isUtilitySpell, spellCost, spellDamage } from '../spells/spellRolls'
import type { PrintOptions } from './printOptions'
import { printInventory, printSpellGroups, unresolvedSpells, usesTickBoxes, type PrintItemSection, type SpellGroupKey } from './printData'

/*
 * The character sheet on paper (A4/Letter, portrait): black ink on white, whatever the app's theme,
 * with empty boxes to write in and tick boxes to cross out. Styles live in `styles/print.css`
 * (`.print-sheet`, `ps-*`); on screen the same markup is the print preview.
 */

/** A labelled box: a printed value, or — with `value` undefined — room to write one. */
function Box({ label, value, sub, wide = false }: { label: string; value?: ReactNode; sub?: ReactNode; wide?: boolean }) {
  return (
    <div className={`ps-box ${wide ? 'ps-box-wide' : ''}`}>
      <span className="ps-box-value">{value ?? '\u00a0'}</span>
      <span className="ps-box-label">{label}</span>
      {sub && <span className="ps-box-sub">{sub}</span>}
    </div>
  )
}

/** `max` tick boxes, the first `crossed` of them crossed out (spent slots, used dice). */
function Ticks({ max, crossed = 0, label }: { max: number; crossed?: number; label?: string }) {
  return (
    <span className="ps-ticks" aria-label={label}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`ps-tick ${i < crossed ? 'is-crossed' : ''}`} />
      ))}
    </span>
  )
}

/** A pool to track: tick boxes when it is small, else "current / max" with the current left blank
 * unless the sheet is prefilled. Ticks mark what is spent, so a full pool prints all boxes empty. */
function Pool({ label, current, max, prefill }: { label: string; current: number; max: number; prefill: boolean }) {
  const spent = prefill ? Math.max(0, Math.min(max, max - current)) : 0
  return (
    <div className="ps-pool">
      <span className="ps-pool-label">{label}</span>
      {usesTickBoxes(max) ? (
        <Ticks max={max} crossed={spent} label={label} />
      ) : (
        <span className="ps-pool-fill">
          <span className="ps-write">{prefill ? current : '\u00a0'}</span>/ {max}
        </span>
      )}
    </div>
  )
}

function Section({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`ps-section ${className}`}>
      <h2 className="ps-h2">{title}</h2>
      {children}
    </section>
  )
}

function SheetHeader({ character, options }: { character: CharacterFrontmatter; options: PrintOptions }) {
  const t = useT()
  const details = [character.species, character.background, character.alignment].filter(Boolean)
  return (
    <header className="ps-head">
      {options.portrait && character.portrait_url && <img src={character.portrait_url} alt="" className="ps-portrait" />}
      <div className="ps-head-main">
        <h1 className="ps-name">{character.name}</h1>
        <p className="ps-sub">
          {t('stats.classLevel', { classes: classSummary(character), level: totalCharacterLevel(character) })}
          {details.length > 0 && ` · ${details.join(' · ')}`}
        </p>
        <p className="ps-line">
          <span>{t('print.player')}</span>
          <span className="ps-rule" />
        </p>
      </div>
      <div className="ps-head-boxes">
        <Box label={t('stats.level')} value={totalCharacterLevel(character)} />
        {!isEndeavour(character) && <Box label={t('print.xp')} value={options.prefill ? character.experience : undefined} wide />}
      </div>
    </header>
  )
}

function CombatRow({ character }: { character: CharacterFrontmatter }) {
  const t = useT()
  const evasion = evasionValue(character)
  const nimble = nimbleInitiative(character)
  const squares = movementSquares(character)
  return (
    <div className="ps-row">
      <Box label={t('stats.armorClass')} value={character.armor_class} sub={character.shield_block ? `+${character.shield_block} ${t('print.block')}` : undefined} />
      {evasion !== undefined && <Box label={t('stats.evasion')} value={evasion} />}
      {character.damage_reduction ? <Box label={t('stats.damageReduction')} value={character.damage_reduction} /> : null}
      {nimble ? (
        <>
          <Box label={t('stats.initiativeOrder')} value={formatModifier(nimble.order)} sub="IN" />
          <Box label={t('stats.initiativeActions')} value={formatModifier(nimble.actions)} sub="BW" />
        </>
      ) : (
        <Box label={t('stats.initiative')} value={formatModifier(initiativeBonus(character))} />
      )}
      <Box label={squares === undefined ? t('stats.speed') : t('stats.movement')} value={squares ?? character.speed} sub={squares !== undefined ? character.speed : undefined} />
      {!isEndeavour(character) && <Box label={t('stats.profBonus')} value={formatModifier(proficiencyBonus(character))} />}
      <Box label={t('stats.passivePerception')} value={passivePerception(character)} />
    </div>
  )
}

function Vitals({ character, options }: { character: CharacterFrontmatter; options: PrintOptions }) {
  const t = useT()
  const prefill = options.prefill
  const resilience = resiliencePool(character)
  const luck = character.conditions?.luck_points
  const exhaustion = maxExhaustion(character)
  const conditions = activeConditions(character)
  return (
    <div className="ps-vitals">
      <div className="ps-row">
        <Box label={t('print.hpCurrent')} value={prefill ? character.hp.current : undefined} sub={t('print.ofMax', { max: character.hp.max })} wide />
        <Box label={t('stats.tempHp')} value={prefill && character.hp.temp ? character.hp.temp : undefined} />
        {resilience && <Box label={t('stats.resilience')} value={prefill ? resilience.current : undefined} sub={t('print.ofMax', { max: resilience.max })} wide />}
        {character.spellcasting?.mana && (
          <Box label={t('stats.mana')} value={prefill ? character.spellcasting.mana.current : undefined} sub={t('print.ofMax', { max: character.spellcasting.mana.max })} wide />
        )}
      </div>
      <div className="ps-trackers">
        {character.hit_dice && (
          <div className="ps-pool">
            <span className="ps-pool-label">
              {t('stats.hitDice')} ({character.hit_dice.die})
            </span>
            {usesTickBoxes(character.hit_dice.total) ? (
              <Ticks max={character.hit_dice.total} crossed={prefill ? (character.hit_dice.used ?? 0) : 0} />
            ) : (
              <span className="ps-pool-fill">
                <span className="ps-write">{prefill ? character.hit_dice.total - (character.hit_dice.used ?? 0) : '\u00a0'}</span>/ {character.hit_dice.total}
              </span>
            )}
          </div>
        )}
        {!isEndeavour(character) && (
          <div className="ps-pool">
            <span className="ps-pool-label">{t('print.deathSaves')}</span>
            <span className="ps-death">
              {t('print.successes')} <Ticks max={3} /> {t('print.failures')} <Ticks max={3} />
            </span>
          </div>
        )}
        <div className="ps-pool">
          <span className="ps-pool-label">{t('stats.exhaustion')}</span>
          <Ticks max={exhaustion} crossed={prefill ? exhaustionLevel(character) : 0} />
        </div>
        {luck && luck.max > 0 && <Pool label={t('stats.luckPoints')} current={luck.current} max={luck.max} prefill={prefill} />}
        {(character.class_resources ?? []).map((resource) => (
          <Pool key={resource.key} label={resource.name} current={resource.current} max={resource.max} prefill={prefill} />
        ))}
      </div>
      <p className="ps-line">
        <span>{t('cards.conditions')}</span>
        <span className="ps-rule">{prefill && conditions.length > 0 ? conditions.join(', ') : ''}</span>
      </p>
    </div>
  )
}

function Abilities({ character }: { character: CharacterFrontmatter }) {
  const t = useT()
  if (isEndeavour(character)) {
    const primary = character.nimble_primary_attributes
    return (
      <Section title={t('cards.abilitiesAndSaves')}>
        <div className="ps-abilities ps-abilities-8">
          {NIMBLE_ATTRIBUTES.map(({ key }) => {
            const value = nimbleAttributeValue(character, key)
            const mode = character.nimble_save_modes?.[key]
            return (
              <div key={key} className={`ps-ability ${primary?.includes(key) ? 'is-core' : ''}`}>
                <span className="ps-ability-abbr">
                  {key.toUpperCase()}
                  {primary?.includes(key) && ' ★'}
                </span>
                <span className="ps-ability-mod">{formatModifier(value)}</span>
                <span className="ps-ability-name">{t(`nimbleAttribute.${key}`)}</span>
                <span className="ps-ability-save">
                  {NIMBLE_SAVE_ATTRIBUTES.includes(key) ? (
                    <>
                      {t('short.save')} {formatModifier(value)}
                      {mode === 'advantage' ? ' ▲' : mode === 'disadvantage' ? ' ▼' : ''}
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>
            )
          })}
        </div>
        {primary && primary.length > 0 && <p className="ps-legend">★ {t('print.coreAttribute')} · ▲/▼ {t('print.saveModes')}</p>}
      </Section>
    )
  }
  return (
    <Section title={t('cards.abilitiesAndSaves')}>
      <div className="ps-abilities">
        {ABILITIES.map(({ key }) => {
          const label = t(`ability.${key}`)
          const proficient = isSavingThrowProficient(character, key)
          return (
            <div key={key} className="ps-ability">
              <span className="ps-ability-abbr">{label.slice(0, 3).toUpperCase()}</span>
              <span className="ps-ability-mod">{formatModifier(abilityModifier(character.abilities[key]))}</span>
              <span className="ps-ability-score">{character.abilities[key]}</span>
              <span className="ps-ability-save">
                <span className={`ps-dot ${proficient ? 'is-filled' : ''}`} /> {t('short.save')} {formatModifier(savingThrowBonus(character, key))}
              </span>
            </div>
          )
        })}
      </div>
    </Section>
  )
}

function SkillList({ character }: { character: CharacterFrontmatter }) {
  const t = useT()
  const nimble = isEndeavour(character)
  return (
    <Section title={t('cards.skills')}>
      <ul className="ps-skills">
        {SKILLS.map(({ key, ability }) => {
          const level = nimble ? undefined : skillProficiencyLevel(character, key)
          const trained = isSkillTrained(character, key)
          return (
            <li key={key} className={trained ? 'is-trained' : ''}>
              {nimble ? (
                <span className="ps-skill-rank">{nimbleSkillValue(character, key) > 0 ? `+${nimbleSkillValue(character, key)}` : ''}</span>
              ) : (
                <span className={`ps-dot ${level === 'none' ? '' : 'is-filled'} ${level === 'expertise' ? 'is-double' : ''}`} />
              )}
              <span className="ps-skill-bonus">{formatModifier(characterSkillBonus(character, key))}</span>
              <span className="ps-skill-name">{t(`skill.${key}`)}</span>
              <span className="ps-skill-ability">{(nimble ? NIMBLE_SKILL_ATTRIBUTES[key] : ability).toUpperCase()}</span>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

const KIND_KEY: Record<string, TranslationKey> = { melee: 'weaponKind.melee', ranged: 'weaponKind.ranged', thrown: 'weaponKind.thrown' }

function AttackTable({ character }: { character: CharacterFrontmatter }) {
  const t = useT()
  const attacks = character.attacks ?? []
  return (
    <Section title={t('cards.attacks')}>
      <table className="ps-table">
        <colgroup>
          <col style={{ width: '24%' }} />
          <col style={{ width: '10%' }} />
          <col style={{ width: '30%' }} />
          <col style={{ width: '36%' }} />
        </colgroup>
        <thead>
          <tr>
            <th>{t('print.name')}</th>
            <th>{t('stats.attack')}</th>
            <th>{t('print.damage')}</th>
            <th>{t('print.notes')}</th>
          </tr>
        </thead>
        <tbody>
          {attacks.map((attack) => (
            <tr key={attack.name}>
              <td className="ps-strong">{attack.name}</td>
              <td className="ps-num">{formatModifier(attack.attack_bonus)}</td>
              <td className="ps-num">
                {attack.damage_dice}
                {attack.damage_bonus ? formatModifier(attack.damage_bonus) : ''}
                {attack.damage_type && <span className="ps-muted"> {linkDisplay(attack.damage_type)}</span>}
              </td>
              <td className="ps-muted">
                {[t(KIND_KEY[attack.kind]), attack.range, ...(attack.properties ?? [])].filter(Boolean).join(', ')}
              </td>
            </tr>
          ))}
          {/* Room for an attack picked up at the table. */}
          {Array.from({ length: Math.max(1, 4 - attacks.length) }, (_, i) => (
            <tr key={`blank-${i}`} className="ps-blank-row">
              <td />
              <td />
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  )
}

function Spellcasting({ character, options }: { character: CharacterFrontmatter; options: PrintOptions }) {
  const t = useT()
  const spellcasting = character.spellcasting
  if (!spellcasting) return null
  const attack = spellAttackBonus(character)
  const slots = Object.entries(spellcasting.slots ?? {})
    .filter(([, slot]) => slot.max > 0)
    .sort(([a], [b]) => Number(a) - Number(b))
  return (
    <Section title={t('cards.spellcasting')}>
      <div className="ps-row">
        <Box label={t('stats.ability')} value={abilityAbbreviation(character, spellcasting.ability)} />
        <Box label={t('stats.saveDC')} value={spellSaveDC(character)} />
        <Box label={t('stats.attack')} value={attack !== undefined ? formatModifier(attack) : '—'} />
      </div>
      {(slots.length > 0 || (character.resource_pools ?? []).length > 0) && (
        <div className="ps-trackers">
          {slots.map(([grade, slot]) => (
            <Pool key={grade} label={t('spells.level', { level: grade })} current={slot.max - slot.used} max={slot.max} prefill={options.prefill} />
          ))}
          {(character.resource_pools ?? []).map((pool) => (
            <Pool key={pool.name} label={pool.name} current={pool.current} max={pool.max} prefill={options.prefill} />
          ))}
        </div>
      )}
    </Section>
  )
}

function SensesBlock({ character }: { character: CharacterFrontmatter }) {
  const t = useT()
  const senses = Object.entries(character.senses ?? {}).filter(([, value]) => value)
  const rows: { label: string; value: string }[] = [
    ...senses.map(([key, value]) => ({ label: t(`senses.${key}` as TranslationKey), value: String(value) })),
    ...(character.languages?.length ? [{ label: t('stats.languages'), value: character.languages.map((l) => linkDisplay(l) || l).join(', ') }] : []),
    ...(character.class_proficiencies?.weapons.length ? [{ label: t('stats.weaponTraining'), value: character.class_proficiencies.weapons.join(', ') }] : []),
    ...(character.class_proficiencies?.armor.length ? [{ label: t('stats.armorTraining'), value: character.class_proficiencies.armor.join(', ') }] : []),
    ...(character.tool_proficiencies?.length ? [{ label: t('stats.tools'), value: character.tool_proficiencies.join(', ') }] : []),
  ]
  if (rows.length === 0) return null
  return (
    <Section title={t('cards.sensesLanguages')}>
      <dl className="ps-dl">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

const USAGES: FeatureUsage[] = ['action', 'reaction', 'passive']

function FeatureItems({ features }: { features: CharacterFeature[] }) {
  const t = useT()
  return (
    <ul className="ps-features">
      {features.map((feature) => (
        <li key={feature.name}>
          <span className="ps-strong">{feature.name}</span>
          {feature.source && <span className="ps-muted"> · {feature.source}</span>}
          {feature.cost?.ap !== undefined && <span className="ps-muted"> · {t('features.apCost', { count: feature.cost.ap })}</span>}
          {feature.cost?.resource && (
            <span className="ps-muted">
              {' '}
              · {feature.cost.resource.amount} {feature.cost.resource.name}
            </span>
          )}
          {feature.description && <span className="ps-feature-text"> — {renderObsidianLine(feature.description, feature.name)}</span>}
        </li>
      ))}
    </ul>
  )
}

function Features({ character }: { character: CharacterFrontmatter }) {
  const t = useT()
  const features = character.features ?? []
  if (features.length === 0) return null
  if (!isEndeavour(character)) {
    return (
      <Section title={t('cards.featuresTraits')} className="ps-flow">
        <FeatureItems features={features} />
      </Section>
    )
  }
  return (
    <Section title={t('cards.featuresTraits')} className="ps-flow">
      {USAGES.map((usage) => {
        const group = features.filter((f) => (f.usage ?? 'passive') === usage)
        if (group.length === 0) return null
        return (
          <div key={usage} className="ps-group">
            <h3 className="ps-h3">{t(`features.${usage}`)}</h3>
            <FeatureItems features={group} />
          </div>
        )
      })}
    </Section>
  )
}

function spellGroupTitle(t: ReturnType<typeof useT>, key: SpellGroupKey): string {
  if (key === 'utility') return t('spells.utility')
  return key === 0 ? t('spells.cantrips') : t('spells.level', { level: key })
}

function spellCostText(t: ReturnType<typeof useT>, character: CharacterFrontmatter, fm: SpellFrontmatter, maxTier: number): string {
  const cost = spellCost(character, fm, maxTier)
  if (!cost) return '—'
  return cost.kind === 'mana' ? t('spells.tierCost', { cost: cost.cost }) : t('spells.slotShort', { level: cost.grade })
}

function Spells({ character, index, options }: { character: CharacterFrontmatter; index: VaultIndex; options: PrintOptions }) {
  const t = useT()
  const groups = printSpellGroups(character, index)
  const unresolved = unresolvedSpells(character, index)
  if (groups.length === 0 && unresolved.length === 0) return null
  const maxTier = highestTier(
    character,
    groups.flatMap((g) => g.spells.filter((s) => !isUtilitySpell(s.frontmatter)).map((s) => s.frontmatter.level)),
  )
  const dc = spellSaveDC(character)
  return (
    <Section title={t('tabs.spells')} className="ps-page-break">
      {groups.map((group) => (
        <div key={group.key} className="ps-group">
          <h3 className="ps-h3">{spellGroupTitle(t, group.key)}</h3>
          <table className="ps-table ps-spells">
            {/* Fixed widths, so the columns line up from one tier's table to the next. */}
            <colgroup>
              <col style={{ width: '24%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '17%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '8%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>{t('print.name')}</th>
                <th>{t('spells.castingTime')}</th>
                <th>{t('spells.range')}</th>
                <th>{t('spells.duration')}</th>
                <th>{t('print.effect')}</th>
                <th>{t('print.cost')}</th>
              </tr>
            </thead>
            <tbody>
              {group.spells.map((spell) => {
                const fm = spell.frontmatter
                const damage = spellDamage(character, fm, fm.level)
                const save = fm.save_ability && dc !== undefined ? t('spells.saveBadge', { dc, ability: abilityAbbreviation(character, fm.save_ability) }) : undefined
                const tags = [fm.concentration && t('print.concentrationShort'), fm.ritual && t('print.ritualShort')].filter(Boolean).join(' ')
                return [
                  <tr key={spell.path} className="ps-spell-row">
                    <td className="ps-strong">
                      {fm.name}
                      {tags && <span className="ps-tag">{tags}</span>}
                    </td>
                    <td>{fm.actions ? `${fm.actions} ${t('spells.apShort')}` : fm.casting_time}</td>
                    <td>{fm.range}</td>
                    <td>{fm.duration}</td>
                    <td className="ps-num">{[damage && `${damage}${fm.damage_type ? ` ${linkDisplay(fm.damage_type)}` : ''}`, save].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="ps-num">{spellCostText(t, character, fm, maxTier)}</td>
                  </tr>,
                  options.spellText && spell.body.trim() && (
                    <tr key={`${spell.path}-text`} className="ps-spell-text">
                      <td colSpan={6}>{renderObsidianBody(spell.body)}</td>
                    </tr>
                  ),
                ]
              })}
            </tbody>
          </table>
        </div>
      ))}
      {unresolved.length > 0 && (
        <p className="ps-legend">
          {t('print.moreSpells')}: {unresolved.join(', ')}
        </p>
      )}
      <p className="ps-legend">{t('print.spellLegend')}</p>
    </Section>
  )
}

function inventoryTitle(t: ReturnType<typeof useT>, section: PrintItemSection): string {
  if (section.kind === 'worn') return t('print.worn')
  if (section.kind === 'equipped') return t('cards.equipped')
  if (section.kind === 'carried') return t('cards.carried')
  return section.capacity ? `${section.title} (${t('print.slots', { count: section.capacity })})` : (section.title ?? '')
}

function Inventory({ character, index, options }: { character: CharacterFrontmatter; index: VaultIndex; options: PrintOptions }) {
  const t = useT()
  const sections = printInventory(character, index)
  const coins = (['gp', 'sp', 'cp'] as const).map((coin) => ({ coin, value: character.currency?.[coin] }))
  return (
    <Section title={t('tabs.inventory')} className="ps-flow">
      <div className="ps-row">
        {coins.map(({ coin, value }) => (
          <Box key={coin} label={t(`currency.${coin}`)} value={options.prefill ? (value ?? 0) : undefined} />
        ))}
      </div>
      <div className="ps-inventory">
        {sections.map((section, i) => (
          <div key={`${section.kind}-${i}`} className="ps-group">
            <h3 className="ps-h3">{inventoryTitle(t, section)}</h3>
            <ul className="ps-items">
              {section.items.map((item, j) => (
                <li key={`${item.name}-${j}`}>
                  <span>{item.name}</span>
                  <span className="ps-muted ps-num">
                    {item.quantity && item.quantity > 1 ? `×${item.quantity}` : ''}
                    {item.weight_lb ? ` ${t('inventory.weightValue', { value: item.weight_lb })}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {/* Loot from the session goes here. */}
        <div className="ps-group">
          <h3 className="ps-h3">{t('print.newItems')}</h3>
          <div className="ps-lines ps-lines-short" />
        </div>
      </div>
    </Section>
  )
}

function Biography({ character, story }: { character: CharacterFrontmatter; story?: string }) {
  const t = useT()
  const bio = character.biography
  const rows: { label: string; value: ReactNode }[] = [
    ...(bio?.personality?.length ? [{ label: t('bio.traits'), value: bio.personality.join(' · ') }] : []),
    ...(bio?.ideals ? [{ label: t('bio.ideals'), value: bio.ideals }] : []),
    ...(bio?.bonds ? [{ label: t('bio.bonds'), value: bio.bonds }] : []),
    ...(bio?.flaws ? [{ label: t('bio.flaws'), value: bio.flaws }] : []),
    ...(bio?.appearance?.length
      ? [
          {
            label: t('bio.appearance'),
            value: bio.appearance
              .map(({ key, value }) => `${appearanceLabel(t, key)}: ${value}`)
              .join(' · '),
          },
        ]
      : bio?.appearance_text
        ? [{ label: t('bio.appearance'), value: bio.appearance_text }]
        : []),
  ]
  if (rows.length === 0 && !story?.trim()) return null
  return (
    <Section title={t('tabs.biography')} className="ps-flow">
      {rows.length > 0 && (
        <dl className="ps-dl">
          {rows.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {story?.trim() && (
        <div className="ps-story">
          <h3 className="ps-h3">{t('bio.story')}</h3>
          {renderObsidianBody(story)}
        </div>
      )}
    </Section>
  )
}

/** The printable sheet. `story` is the backstory, as the sheet's Biography tab gets it. */
export function PrintSheet({ character, index, options, story }: { character: CharacterFrontmatter; index: VaultIndex; options: PrintOptions; story?: string }) {
  const t = useT()
  const { lang } = useI18n()
  // The date the page was opened: stable across re-renders while the options change.
  const [printed] = useState(() => new Date().toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB'))
  return (
    <VaultIndexProvider index={index}>
      <article className="print-sheet" lang={lang}>
        <SheetHeader character={character} options={options} />
        <CombatRow character={character} />
        <Vitals character={character} options={options} />
        <div className="ps-columns">
          <div className="ps-col">
            <Abilities character={character} />
            <Spellcasting character={character} options={options} />
            <SensesBlock character={character} />
          </div>
          <div className="ps-col">
            <SkillList character={character} />
          </div>
        </div>
        <AttackTable character={character} />
        {options.features && <Features character={character} />}
        {options.inventory && <Inventory character={character} index={index} options={options} />}
        {options.spells && <Spells character={character} index={index} options={options} />}
        {options.biography && <Biography character={character} story={story} />}
        {options.notes && (
          <Section title={t('print.sessionNotes')} className="ps-page-break">
            <div className="ps-lines" />
          </Section>
        )}
        <footer className="ps-footer">{t('print.footer', { date: printed })}</footer>
      </article>
    </VaultIndexProvider>
  )
}
