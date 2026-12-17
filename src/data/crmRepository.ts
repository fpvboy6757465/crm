import { createEmptyState, STATE_VERSION } from '../domain/crm'
import { isDealStage, type Contact, type CrmState, type Deal, type Task } from '../domain/types'

export const STORAGE_KEY = 'crm.state.v1'

export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export function getBrowserStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function isContact(value: unknown): value is Contact {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'number' &&
    typeof item.name === 'string' &&
    typeof item.company === 'string' &&
    typeof item.role === 'string' &&
    typeof item.email === 'string' &&
    typeof item.phone === 'string' &&
    typeof item.createdAt === 'number'
  )
}

function isDeal(value: unknown): value is Deal {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'number' &&
    typeof item.title === 'string' &&
    (item.contactId === null || typeof item.contactId === 'number') &&
    typeof item.amount === 'number' &&
    Number.isFinite(item.amount) &&
    isDealStage(item.stage) &&
    typeof item.note === 'string' &&
    typeof item.createdAt === 'number'
  )
}

function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'number' &&
    typeof item.title === 'string' &&
    typeof item.dueDate === 'string' &&
    (item.contactId === null || typeof item.contactId === 'number') &&
    typeof item.done === 'boolean' &&
    typeof item.createdAt === 'number'
  )
}

/** Читает состояние; повреждённые записи пропускаются, а не роняют приложение. */
export function loadState(storage: KeyValueStorage | null = getBrowserStorage()): CrmState {
  if (!storage) return createEmptyState()
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return createEmptyState()
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return createEmptyState()
    const candidate = parsed as Record<string, unknown>
    if (candidate.version !== STATE_VERSION) return createEmptyState()
    if (!Array.isArray(candidate.contacts) || !Array.isArray(candidate.deals) || !Array.isArray(candidate.tasks)) {
      return createEmptyState()
    }
    const contacts = candidate.contacts.filter(isContact)
    const deals = candidate.deals.filter(isDeal)
    const tasks = candidate.tasks.filter(isTask)
    const maxId = Math.max(0, ...contacts.map((x) => x.id), ...deals.map((x) => x.id), ...tasks.map((x) => x.id))
    const nextId =
      typeof candidate.nextId === 'number' && Number.isInteger(candidate.nextId) && candidate.nextId > maxId
        ? candidate.nextId
        : maxId + 1
    return {
      version: STATE_VERSION,
      isDemo: candidate.isDemo === true,
      contacts,
      deals,
      tasks,
      nextId,
    }
  } catch {
    return createEmptyState()
  }
}

export function saveState(state: CrmState, storage: KeyValueStorage | null = getBrowserStorage()): void {
  if (!storage) return
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Переполнение квоты или приватный режим: состояние останется в памяти.
  }
}

export function clearStoredState(storage: KeyValueStorage | null = getBrowserStorage()): void {
  if (!storage) return
  try {
    storage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
