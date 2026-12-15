import { describe, expect, it } from 'vitest'
import { sampleVaultFiles, sampleVaultImages } from '../sample-vault'
import { buildVault } from '../vault/parseFrontmatter'
import { questById } from './questCatalog'
import { fitsQuest, metNeeds } from './useStartQuest'

const elandra = buildVault(sampleVaultFiles, sampleVaultImages).characters.find((c) => c.frontmatter.name === 'Elandra Windrider')!
const quest = (id: string) => questById(id)!

describe('which sheet a quest fits', () => {
  it('reads spells, biography and knives off the character', () => {
    expect(metNeeds(elandra).split(' ').sort()).toEqual(['biography', 'knives', 'spells'])
    expect(metNeeds(undefined)).toBe('')
  })

  it('counts a backstory in the frontmatter as a biography, as the sheet does', () => {
    const bare = { ...elandra, body: '', frontmatter: { ...elandra.frontmatter, biography: undefined, backstory: undefined } }
    expect(metNeeds(bare)).not.toContain('biography')
    expect(metNeeds({ ...bare, frontmatter: { ...bare.frontmatter, backstory: 'Born in a library.' } })).toContain('biography')
  })

  it('runs a sheet quest only where the character meets what it needs', () => {
    expect(fitsQuest(quest('stories-knives'), 'biography knives')).toBe(true)
    expect(fitsQuest(quest('stories-knives'), 'biography')).toBe(false)
    expect(fitsQuest(quest('gear-cast'), '')).toBe(false)
    expect(fitsQuest(quest('sheet-roll'), '')).toBe(true)
    // Needs that aren't the character's (a chronicle, the Owlbear room) are checked elsewhere.
    expect(fitsQuest(quest('stories-chronicle'), '')).toBe(true)
  })
})
