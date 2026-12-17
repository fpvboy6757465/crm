import { describe, expect, it } from 'vitest'
import {
  addContact,
  addDaysIso,
  addDeal,
  addTask,
  clearState,
  computeMetrics,
  createDemoState,
  createEmptyState,
  deleteContact,
  deleteDeal,
  deleteTask,
  filterContacts,
  filterTasks,
  formatDate,
  formatMoney,
  isValidDate,
  parseAmount,
  setDealStage,
  shiftDealStage,
  sortTasks,
  stageSummaries,
  todayIso,
  toggleTask,
} from './crm'

describe('CRM domain', () => {
  it('starts empty', () => {
    const state = createEmptyState()
    expect(state.contacts).toEqual([])
    expect(state.deals).toEqual([])
    expect(state.tasks).toEqual([])
    expect(state.nextId).toBe(1)
    expect(computeMetrics(state)).toMatchObject({
      contacts: 0,
      openDeals: 0,
      pipelineAmount: 0,
      wonAmount: 0,
      winRate: 0,
      openTasks: 0,
      overdueTasks: 0,
    })
  })

  it('adds contacts, deals and tasks with unique ids', () => {
    let state = createEmptyState()
    state = addContact(state, { name: ' Анна ', company: ' Север ', role: ' Директор ', email: 'anna@example.ru', phone: '+7 900 1' }, 10)
    state = addDeal(state, { title: ' Сделка ', contactId: 1, amount: 1000.126, stage: 'negotiation', note: ' Заметка ' }, 11)
    state = addTask(state, { title: ' Позвонить ', dueDate: '2026-02-10', contactId: 1 }, 12)

    expect(state.contacts[0]).toMatchObject({ id: 1, name: 'Анна', company: 'Север', role: 'Директор' })
    expect(state.deals[0]).toMatchObject({ id: 2, title: 'Сделка', amount: 1000.13, contactId: 1, stage: 'negotiation' })
    expect(state.tasks[0]).toMatchObject({ id: 3, title: 'Позвонить', dueDate: '2026-02-10', done: false })
    expect(state.nextId).toBe(4)
  })

  it('rejects invalid input', () => {
    const state = addContact(createEmptyState(), { name: 'Анна' })
    expect(() => addContact(state, { name: '   ' })).toThrow('имя')
    expect(() => addContact(state, { name: 'Я', email: 'bad' })).toThrow('email')
    expect(() => addContact(state, { name: 'Я', phone: '1'.repeat(31) })).toThrow('Телефон')
    expect(() => addDeal(state, { title: '', amount: 10 })).toThrow('название')
    expect(() => addDeal(state, { title: 'X', amount: 0 })).toThrow('Сумма')
    expect(() => addDeal(state, { title: 'X', amount: -5 })).toThrow('Сумма')
    expect(() => addDeal(state, { title: 'X', amount: 10, contactId: 999 })).toThrow('Контакт')
    expect(() => addTask(state, { title: 'X', dueDate: '10.02.2026' })).toThrow('Дата')
    expect(() => addTask(state, { title: '', dueDate: '2026-02-10' })).toThrow('название')
    expect(() => addTask(state, { title: 'X', dueDate: '2026-02-10', contactId: 999 })).toThrow('Контакт')
  })

  it('deletes entities and clears contact references', () => {
    let state = createDemoState(new Date('2026-02-10T12:00:00Z'))
    const contact = state.contacts[0]
    const dealCount = state.deals.length
    const taskCount = state.tasks.length
    state = deleteContact(state, contact.id)
    expect(state.contacts.some((item) => item.id === contact.id)).toBe(false)
    expect(state.deals).toHaveLength(dealCount)
    expect(state.tasks).toHaveLength(taskCount)
    expect(state.deals.every((deal) => deal.contactId !== contact.id)).toBe(true)
    expect(state.tasks.every((task) => task.contactId !== contact.id)).toBe(true)

    const dealId = state.deals[0].id
    state = deleteDeal(state, dealId)
    expect(state.deals.some((deal) => deal.id === dealId)).toBe(false)

    const taskId = state.tasks[0].id
    state = deleteTask(state, taskId)
    expect(state.tasks.some((task) => task.id === taskId)).toBe(false)
    expect(clearState().contacts).toEqual([])
  })

  it('moves deals through pipeline stages', () => {
    let state = createEmptyState()
    state = addDeal(state, { title: 'A', amount: 100 })
    expect(state.deals[0].stage).toBe('new')
    state = shiftDealStage(state, 1, 1)
    expect(state.deals[0].stage).toBe('negotiation')
    state = shiftDealStage(state, 1, -1)
    expect(state.deals[0].stage).toBe('new')
    expect(shiftDealStage(state, 1, -1).deals[0].stage).toBe('new')
    state = setDealStage(state, 1, 'won')
    expect(state.deals[0].stage).toBe('won')
    state = shiftDealStage(state, 1, 1)
    expect(state.deals[0].stage).toBe('lost')
    expect(shiftDealStage(state, 1, 1).deals[0].stage).toBe('lost')
    expect(() => setDealStage(state, 1, 'bad' as never)).toThrow()
  })

  it('toggles tasks and filters by state', () => {
    let state = addTask(createEmptyState(), { title: 'A', dueDate: '2026-02-01' })
    state = addTask(state, { title: 'B', dueDate: '2026-02-02' })
    state = toggleTask(state, 1)
    expect(state.tasks[0].done).toBe(true)
    expect(filterTasks(state.tasks, 'all')).toHaveLength(2)
    expect(filterTasks(state.tasks, 'open').map((t) => t.title)).toEqual(['B'])
    expect(filterTasks(state.tasks, 'done').map((t) => t.title)).toEqual(['A'])
    expect(sortTasks(state.tasks).map((t) => t.title)).toEqual(['B', 'A'])
  })

  it('searches contacts case-insensitively across fields', () => {
    const state = createDemoState(new Date('2026-02-10T12:00:00Z'))
    expect(filterContacts(state.contacts, 'анна').map((c) => c.name)).toEqual(['Анна Смирнова'])
    expect(filterContacts(state.contacts, 'CTO').map((c) => c.name)).toEqual(['Илья Петров'])
    expect(filterContacts(state.contacts, 'romashka')).toHaveLength(1)
    expect(filterContacts(state.contacts, '  ')).toHaveLength(state.contacts.length)
    expect(filterContacts(state.contacts, 'нет такого')).toEqual([])
  })

  it('computes dashboard metrics and stage summaries', () => {
    let state = createEmptyState()
    state = addContact(state, { name: 'A' })
    state = addDeal(state, { title: '1', amount: 100, stage: 'new' })
    state = addDeal(state, { title: '2', amount: 200, stage: 'negotiation' })
    state = addDeal(state, { title: '3', amount: 300, stage: 'proposal' })
    state = addDeal(state, { title: '4', amount: 400, stage: 'won' })
    state = addDeal(state, { title: '5', amount: 500, stage: 'lost' })
    state = addTask(state, { title: 'overdue', dueDate: '2026-02-01' })
    state = addTask(state, { title: 'today', dueDate: '2026-02-10' })
    state = addTask(state, { title: 'done', dueDate: '2026-02-01' })
    state = toggleTask(state, 9)

    const metrics = computeMetrics(state, '2026-02-10')
    expect(metrics).toEqual({
      contacts: 1,
      openDeals: 3,
      pipelineAmount: 600,
      wonAmount: 400,
      wonCount: 1,
      lostCount: 1,
      winRate: 50,
      openTasks: 2,
      overdueTasks: 1,
    })

    const summaries = stageSummaries(state)
    expect(summaries.map((s) => [s.stage.id, s.count, s.amount])).toEqual([
      ['new', 1, 100],
      ['negotiation', 1, 200],
      ['proposal', 1, 300],
      ['won', 1, 400],
      ['lost', 1, 500],
    ])
  })

  it('builds demo state with full pipeline and tasks', () => {
    const state = createDemoState(new Date('2026-02-10T12:00:00Z'))
    expect(state.isDemo).toBe(true)
    expect(state.contacts).toHaveLength(6)
    expect(state.deals).toHaveLength(7)
    expect(state.tasks).toHaveLength(5)
    expect(state.tasks.filter((task) => task.done)).toHaveLength(1)
    const metrics = computeMetrics(state, '2026-02-10')
    expect(metrics.pipelineAmount).toBe(450_000 + 280_000 + 180_000 + 620_000 + 390_000)
    expect(metrics.wonAmount).toBe(150_000)
    expect(metrics.winRate).toBe(50)
    expect(metrics.overdueTasks).toBe(1)
    expect(state.contacts.every((contact) => state.deals.concat().some((deal) => deal.contactId === contact.id) || state.tasks.some((task) => task.contactId === contact.id))).toBe(true)
  })

  it('formats and validates values', () => {
    expect(formatMoney(1234567)).toBe('1\u00A0234\u00A0567\u00A0₽')
    expect(formatMoney(-500.5)).toBe('−500,5\u00A0₽')
    expect(formatDate('2026-02-05')).toBe('05.02')
    expect(isValidDate('2026-02-28')).toBe(true)
    expect(isValidDate('2026-02-30')).toBe(false)
    expect(isValidDate('2026-13-01')).toBe(false)
    expect(isValidDate('05.02.2026')).toBe(false)
    expect(parseAmount('1 250,5')).toBe(1250.5)
    expect(parseAmount('100')).toBe(100)
    expect(parseAmount('0')).toBeNull()
    expect(parseAmount('-5')).toBeNull()
    expect(parseAmount('abc')).toBeNull()
    expect(todayIso(new Date('2026-02-10T12:00:00Z'))).toMatch(/^2026-02-10$/)
    expect(addDaysIso('2026-02-28', 2)).toBe('2026-03-02')
    expect(addDaysIso('2026-01-01', -1)).toBe('2025-12-31')
  })
})
