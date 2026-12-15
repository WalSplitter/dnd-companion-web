import { describe, expect, it } from 'vitest'
import { consultOracle, ORACLE_KINDS } from './oracleTables'

const first = <T,>(list: readonly T[]) => list[0]

describe('consultOracle', () => {
  it('answers every kind in both languages', () => {
    for (const kind of ORACLE_KINDS) {
      const en = consultOracle(kind, 'en', first)
      const de = consultOracle(kind, 'de', first)
      expect(en.title).toBeTruthy()
      expect(de.title).toBeTruthy()
      expect(de.details.map((d) => d.label)).toEqual(en.details.map((d) => d.label))
    }
  })

  it('builds an NPC from name, look, manner and secret', () => {
    const npc = consultOracle('npc', 'de', first)
    expect(npc.title).toBe('Aldric Ashdown')
    expect(npc.details.map((d) => d.label)).toEqual(['look', 'manner', 'secret'])
    expect(npc.details[0].text).toBe('eine mehr als einmal gebrochene Nase')
  })
})
