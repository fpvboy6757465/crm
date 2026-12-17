import { describe, expect, it } from 'vitest'
import { addContact, addDeal, createDemoState, createEmptyState } from '../domain/crm'
import { clearStoredState, loadState, saveState, STORAGE_KEY, type KeyValueStorage } from './crmRepository'

class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>()
  getItem(key: string) { return this.data.get(key) ?? null }
  setItem(key: string, value: string) { this.data.set(key, value) }
  removeItem(key: string) { this.data.delete(key) }
}

describe('CRM repository', () => {
  it('starts empty without storage', () => {
    expect(loadState(null)).toEqual(createEmptyState())
    expect(() => saveState(createEmptyState(), null)).not.toThrow()
    expect(() => clearStoredState(null)).not.toThrow()
  })

  it('round-trips state', () => {
    const storage = new MemoryStorage()
    let state = createEmptyState()
    state = addContact(state, { name: 'Анна', email: 'anna@example.ru' })
    state = addDeal(state, { title: 'Сделка', amount: 1000, contactId: 1, stage: 'proposal' })
    saveState(state, storage)
    expect(loadState(storage)).toEqual(state)
  })

  it('returns empty state for broken or foreign data', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEY, '{broken')
    expect(loadState(storage)).toEqual(createEmptyState())
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, contacts: [], deals: [], tasks: [], nextId: 1 }))
    expect(loadState(storage)).toEqual(createEmptyState())
    storage.setItem(STORAGE_KEY, JSON.stringify(null))
    expect(loadState(storage)).toEqual(createEmptyState())
  })

  it('drops damaged records and repairs nextId', () => {
    const storage = new MemoryStorage()
    const good = createDemoState()
    const raw = {
      ...good,
      nextId: 1,
      contacts: [...good.contacts, { id: 'bad' }],
      deals: [...good.deals, { id: 99, title: 'broken' }],
      tasks: [...good.tasks, null],
    }
    storage.setItem(STORAGE_KEY, JSON.stringify(raw))
    const loaded = loadState(storage)
    expect(loaded.contacts).toHaveLength(6)
    expect(loaded.deals).toHaveLength(7)
    expect(loaded.tasks).toHaveLength(5)
    expect(loaded.nextId).toBe(19)
  })

  it('clears stored state', () => {
    const storage = new MemoryStorage()
    saveState(createEmptyState(), storage)
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull()
    clearStoredState(storage)
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('ignores storage write errors', () => {
    const storage: KeyValueStorage = {
      getItem: () => null,
      setItem: () => { throw new Error('quota') },
      removeItem: () => { throw new Error('quota') },
    }
    expect(() => saveState(createEmptyState(), storage)).not.toThrow()
    expect(() => clearStoredState(storage)).not.toThrow()
  })
})
