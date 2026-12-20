import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeAll, describe, expect, it } from 'vitest'
import { I18nProvider } from '../../i18n/I18nContext'
import { useVaultStore } from '../../store/vaultStore'
import type { CharacterFrontmatter, VaultFile } from '../../vault/types'
import { PrintSheet } from './PrintSheet'
import { printInventory, printSpellGroups, usesTickBoxes } from './printData'
import { DEFAULT_PRINT_OPTIONS, parsePrintOptions, type PrintOptions } from './printOptions'

type VaultCharacter = VaultFile<CharacterFrontmatter>

function sheet(c: VaultCharacter, options: Partial<PrintOptions> = {}) {
  const { index } = useVaultStore.getState()
  return (
    <I18nProvider>
      <MemoryRouter>
        <PrintSheet character={c.frontmatter} index={index} options={{ ...DEFAULT_PRINT_OPTIONS, ...options }} story={c.frontmatter.backstory ?? c.body} />
      </MemoryRouter>
    </I18nProvider>
  )
}

describe('print options', () => {
  it('falls back to the defaults for missing, garbled or mistyped values', () => {
    expect(parsePrintOptions(null)).toEqual(DEFAULT_PRINT_OPTIONS)
    expect(parsePrintOptions('{not json')).toEqual(DEFAULT_PRINT_OPTIONS)
    expect(parsePrintOptions('{"spells": false, "notes": "yes", "unknown": true}')).toEqual({ ...DEFAULT_PRINT_OPTIONS, spells: false })
  })
})

describe('usesTickBoxes', () => {
  it('draws small pools as boxes and big ones as a number to write', () => {
    expect(usesTickBoxes(0)).toBe(false)
    expect(usesTickBoxes(4)).toBe(true)
    expect(usesTickBoxes(12)).toBe(true)
    expect(usesTickBoxes(30)).toBe(false)
  })
})

describe('PrintSheet', () => {
  let characters: VaultCharacter[]

  beforeAll(async () => {
    await useVaultStore.getState().loadSampleVault()
    characters = useVaultStore.getState().vault.characters
  })

  it('prints every sample character without failing', () => {
    for (const character of characters) {
      const { unmount } = render(sheet(character, { spellText: true, biography: true }))
      expect(screen.getByRole('heading', { level: 1, name: character.frontmatter.name })).toBeInTheDocument()
      unmount()
    }
  })

  it('groups a caster’s known spells by tier, in order', () => {
    const caster = characters.find((c) => (c.frontmatter.spells_known?.length ?? 0) > 0)!
    const groups = printSpellGroups(caster.frontmatter, useVaultStore.getState().index)
    expect(groups.length).toBeGreaterThan(0)
    const tiers = groups.map((g) => g.key).filter((k): k is number => k !== 'utility')
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b))
    for (const group of groups) expect(group.spells.length).toBeGreaterThan(0)
  })

  it('lists the inventory, and leaves the boxes blank when not prefilled', () => {
    const { index } = useVaultStore.getState()
    const carrier = characters.find((c) => printInventory(c.frontmatter, index).some((s) => s.items.length > 0))!
    const firstItem = printInventory(carrier.frontmatter, index).find((s) => s.items.length > 0)!.items[0]

    const { container, unmount } = render(sheet(carrier))
    expect(screen.getAllByText(firstItem.name).length).toBeGreaterThan(0)
    unmount()

    const blank = render(sheet({ ...carrier, frontmatter: { ...carrier.frontmatter, hp: { ...carrier.frontmatter.hp, current: 4321 } } }, { prefill: false }))
    expect(blank.container.textContent).not.toContain('4321')
    expect(container).toBeDefined()
  })

  it('leaves out the spells, inventory and notes when they are switched off', () => {
    const caster = characters.find((c) => (c.frontmatter.spells_known?.length ?? 0) > 0)!
    render(sheet(caster, { spells: false, inventory: false, notes: false, features: false }))
    expect(screen.queryByRole('heading', { level: 2, name: /^(zauber|spells)$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2, name: /^(inventar|inventory)$/i })).not.toBeInTheDocument()
  })
})
