import { describe, expect, it } from 'vitest'
import { auditEntries, timeline } from './data'
import {
  WORKSPACE_STORAGE_KEY, createInitialWorkspace, loadWorkspace, saveWorkspace,
} from './repository'

function memoryStorage(initial?: Record<string, string>) {
  const values = new Map(Object.entries(initial ?? {}))
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

describe('workspace repository', () => {
  const fallback = createInitialWorkspace(timeline, auditEntries)

  it('round-trips a valid workspace', () => {
    const storage = memoryStorage()
    saveWorkspace(storage, fallback)
    expect(loadWorkspace(storage, { version: 1, events: [], auditEntries: [] })).toEqual(fallback)
  })

  it('reports storage quota or privacy failures without throwing', () => {
    const unavailable = { setItem: () => { throw new Error('Quota exceeded') } }
    expect(saveWorkspace(unavailable, fallback)).toBe(false)
  })

  it('uses fixtures when storage is corrupt or the schema version is unknown', () => {
    const corrupt = memoryStorage({ [WORKSPACE_STORAGE_KEY]: '{nope' })
    const unknown = memoryStorage({ [WORKSPACE_STORAGE_KEY]: JSON.stringify({ version: 2, events: [], auditEntries: [] }) })
    expect(loadWorkspace(corrupt, fallback)).toBe(fallback)
    expect(loadWorkspace(unknown, fallback)).toBe(fallback)
  })

  it('rejects event records without required provenance fields', () => {
    const storage = memoryStorage({
      [WORKSPACE_STORAGE_KEY]: JSON.stringify({ version: 1, events: [{ id: 'broken' }], auditEntries: [] }),
    })
    expect(loadWorkspace(storage, fallback)).toBe(fallback)
  })

  it('rejects malformed audit records', () => {
    const storage = memoryStorage({
      [WORKSPACE_STORAGE_KEY]: JSON.stringify({ version: 1, events: [], auditEntries: [{ id: 'broken' }] }),
    })
    expect(loadWorkspace(storage, fallback)).toBe(fallback)
  })
})
