import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CharacterFrontmatter, Vault } from '../vault/types'
import { folderWriter, sandboxWriter, type VaultWriter } from '../vault/writeback/persist'
import { useErrorLogStore } from './errorLogStore'
import { useVaultStore } from './vaultStore'

const character = (name: string, hp: number) => ({ path: `${name}.md`, body: '', frontmatter: { name, hp } as unknown as CharacterFrontmatter })

function fakeHandle(content: string, failOnWrite = false) {
  let text = content
  return {
    getFile: async () => ({ text: async () => text }),
    createWritable: async () => ({
      write: async (data: string) => {
        if (failOnWrite) throw new Error('disk full')
        text = data
      },
      close: async () => {},
    }),
  } as unknown as FileSystemFileHandle
}

function setup(handle: FileSystemFileHandle) {
  useVaultStore.setState({
    vault: { characters: [character('A', 1), character('B', 1)] } as unknown as Vault,
    writer: folderWriter(new Map([['A.md', handle]])),
    editPermission: 'granted',
    writeError: null,
  })
}

const hpOf = (name: string) => (useVaultStore.getState().vault.characters.find((c) => c.frontmatter.name === name)!.frontmatter as unknown as { hp: number }).hp
const bump = (c: CharacterFrontmatter) => ({ ...c, hp: 9 }) as unknown as CharacterFrontmatter

describe('vaultStore vault lifecycle', () => {
  it('starts with nothing opened, so the sample vault never flashes by before the last vault loads', () => {
    const initial = useVaultStore.getInitialState()
    expect(initial.source).toBe('none')
    expect(initial.status).toBe('idle')
    expect(initial.vault.characters).toHaveLength(0)
  })

  it('opens the sample vault on request and closes back to the empty state', async () => {
    expect(await useVaultStore.getState().loadSampleVault()).toBe(true)
    expect(useVaultStore.getState().source).toBe('sample')
    expect(useVaultStore.getState().vault.characters.length).toBeGreaterThan(0)

    useVaultStore.getState().closeVault()
    expect(useVaultStore.getState().source).toBe('none')
    expect(useVaultStore.getState().vault.characters).toHaveLength(0)
  })

  it('lets the sample vault be edited in memory only, and restores it when opened again', async () => {
    await useVaultStore.getState().loadSampleVault()
    expect(useVaultStore.getState().editPermission).toBe('granted')
    const { path, frontmatter } = useVaultStore.getState().vault.characters.find((c) => c.frontmatter.name === 'Borin Eisenfaust')!
    const original = frontmatter.hp.current

    await useVaultStore.getState().updateCharacterField(path, frontmatter._write?.hp_current, 1, (c) => ({ ...c, hp: { ...c.hp, current: 1 } }))
    const borin = () => useVaultStore.getState().vault.characters.find((c) => c.path === path)!.frontmatter
    expect(borin().hp.current).toBe(1)
    expect(useVaultStore.getState().writeError).toBeNull()

    await useVaultStore.getState().loadSampleVault()
    expect(borin().hp.current).toBe(original)
    useVaultStore.getState().closeVault()
  })
})

describe('vaultStore.updateCharacterField', () => {
  beforeEach(() => {
    useErrorLogStore.getState().clear()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('keeps the optimistic edit when the write succeeds', async () => {
    setup(fakeHandle('---\nhp: 1\n---\n'))
    await useVaultStore.getState().updateCharacterField('A.md', { path: 'A.md', keyPath: ['hp'] }, 9, bump)
    expect(hpOf('A')).toBe(9)
    expect(useVaultStore.getState().writeError).toBeNull()
  })

  it('rolls back only the edited character and logs a retryable error when the write fails', async () => {
    setup(fakeHandle('---\nhp: 1\n---\n', true))
    // A concurrent edit to another character must survive the rollback.
    const pending = useVaultStore.getState().updateCharacterField('A.md', { path: 'A.md', keyPath: ['hp'] }, 9, bump)
    useVaultStore.setState((s) => ({ vault: { ...s.vault, characters: s.vault.characters.map((c) => (c.path === 'B.md' ? character('B', 5) : c)) } }))
    await pending

    expect(hpOf('A')).toBe(1)
    expect(hpOf('B')).toBe(5)
    expect(useVaultStore.getState().writeError).toBe('disk full')
    const [entry] = useErrorLogStore.getState().entries
    expect(entry.source).toBe('vault.updateCharacterField')
    expect(entry.action).toBeDefined()
  })

  it('is a no-op without edit permission', async () => {
    setup(fakeHandle('---\nhp: 1\n---\n'))
    useVaultStore.setState({ editPermission: 'not-requested' })
    await useVaultStore.getState().updateCharacterField('A.md', { path: 'A.md', keyPath: ['hp'] }, 9, bump)
    expect(hpOf('A')).toBe(1)
  })
})

describe('vaultStore.setCampaignJournal', () => {
  beforeEach(() => {
    useErrorLogStore.getState().clear()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  const entry = { id: 'e1', kind: 'quest', text: 'Zum Steinkreis' } as const

  function setupCampaign(writer: VaultWriter) {
    useVaultStore.setState({
      vault: { characters: [], campaign: { path: 'Kampagnenbuch.md', create: '---\n---\n', dms: [], entries: [] } } as unknown as Vault,
      writer,
      editPermission: 'granted',
      writeError: null,
    })
  }

  it('creates the note on the first entry, and stops offering to create it', async () => {
    setupCampaign(sandboxWriter)
    await useVaultStore.getState().setCampaignJournal([entry])
    const campaign = useVaultStore.getState().vault.campaign!
    expect(campaign.entries).toEqual([entry])
    expect(campaign.create).toBeUndefined()
  })

  it('rolls back, still to be created, when the write fails', async () => {
    setupCampaign({ ...sandboxWriter, write: () => Promise.reject(new Error('disk full')) })
    await useVaultStore.getState().setCampaignJournal([entry])
    const campaign = useVaultStore.getState().vault.campaign!
    expect(campaign.entries).toEqual([])
    expect(campaign.create).toBeDefined()
    expect(useErrorLogStore.getState().entries).toHaveLength(1)
  })
})

describe('vaultStore.setCampaignOwlbear', () => {
  const ROOM = 'https://www.owlbear.rodeo/room/abc123/Dornfurt'

  function setup(dms: string[]) {
    useVaultStore.setState({
      vault: { characters: [], campaign: { path: 'Kampagnenbuch.md', create: '---\n---\n', dms, entries: [] } } as unknown as Vault,
      writer: sandboxWriter,
      editPermission: 'granted',
      githubLogin: 'player-one',
      writeError: null,
    })
  }

  it('lets anyone who may write set and clear it, not only the DM', async () => {
    setup(['LorenJaffrey'])
    await useVaultStore.getState().setCampaignOwlbear(ROOM)
    expect(useVaultStore.getState().vault.campaign!.owlbear).toBe(ROOM)
    expect(useVaultStore.getState().vault.campaign!.create).toBeUndefined()

    await useVaultStore.getState().setCampaignOwlbear(undefined)
    expect(useVaultStore.getState().vault.campaign!.owlbear).toBeUndefined()
  })

  it('does nothing without edit permission', async () => {
    setup([])
    useVaultStore.setState({ editPermission: 'not-requested' })
    await useVaultStore.getState().setCampaignOwlbear(ROOM)
    expect(useVaultStore.getState().vault.campaign!.owlbear).toBeUndefined()
  })
})
