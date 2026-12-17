import {
  isDealStage,
  OPEN_STAGES,
  STAGES,
  stageDefinition,
  type Contact,
  type ContactInput,
  type CrmState,
  type Deal,
  type DealInput,
  type DealStage,
  type StageDefinition,
  type Task,
  type TaskFilter,
  type TaskInput,
} from './types'

export const STATE_VERSION = 1
export const MAX_DEAL_AMOUNT = 1_000_000_000_000

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function createEmptyState(): CrmState {
  return { version: STATE_VERSION, isDemo: false, contacts: [], deals: [], tasks: [], nextId: 1 }
}

export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDaysIso(isoDate: string, delta: number): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + delta))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function formatDate(isoDate: string): string {
  if (!isValidDate(isoDate)) return isoDate
  const [, month, day] = isoDate.split('-')
  return `${day}.${month}`
}

export function formatMoney(value: number): string {
  const rounded = round2(value)
  const absolute = Math.abs(rounded)
  const formatted = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(absolute)
  const sign = rounded < 0 ? '−' : ''
  return `${sign}${formatted}\u00A0₽`
}

export function parseAmount(raw: string): number | null {
  const text = raw.trim().replace(/\s+/g, '').replace(',', '.')
  if (!/^\d{1,13}(\.\d{1,2})?$/.test(text)) return null
  const value = Number(text)
  if (!Number.isFinite(value) || value <= 0 || value > MAX_DEAL_AMOUNT) return null
  return round2(value)
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function addContact(state: CrmState, input: ContactInput, now = Date.now()): CrmState {
  const name = input.name.trim()
  if (!name) throw new Error('Укажите имя контакта')
  if (name.length > 60) throw new Error('Имя не длиннее 60 символов')
  const company = (input.company ?? '').trim()
  if (company.length > 80) throw new Error('Компания не длиннее 80 символов')
  const role = (input.role ?? '').trim()
  if (role.length > 60) throw new Error('Должность не длиннее 60 символов')
  const email = (input.email ?? '').trim()
  if (email && (!EMAIL_RE.test(email) || email.length > 100)) throw new Error('Проверьте email')
  const phone = (input.phone ?? '').trim()
  if (phone.length > 30) throw new Error('Телефон не длиннее 30 символов')
  const contact: Contact = {
    id: state.nextId,
    name,
    company,
    role,
    email,
    phone,
    createdAt: now,
  }
  return {
    ...state,
    isDemo: false,
    contacts: [...state.contacts, contact],
    nextId: state.nextId + 1,
  }
}

export function addDeal(state: CrmState, input: DealInput, now = Date.now()): CrmState {
  const title = input.title.trim()
  if (!title) throw new Error('Укажите название сделки')
  if (title.length > 80) throw new Error('Название не длиннее 80 символов')
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > MAX_DEAL_AMOUNT) {
    throw new Error('Сумма должна быть больше нуля')
  }
  const stage = input.stage ?? 'new'
  if (!isDealStage(stage)) throw new Error('Неизвестный этап сделки')
  const contactId = input.contactId ?? null
  if (contactId !== null && !state.contacts.some((item) => item.id === contactId)) {
    throw new Error('Контакт не найден')
  }
  const note = (input.note ?? '').trim()
  if (note.length > 120) throw new Error('Комментарий не длиннее 120 символов')
  const deal: Deal = {
    id: state.nextId,
    title,
    contactId,
    amount: round2(input.amount),
    stage,
    note,
    createdAt: now,
  }
  return { ...state, isDemo: false, deals: [...state.deals, deal], nextId: state.nextId + 1 }
}

export function addTask(state: CrmState, input: TaskInput, now = Date.now()): CrmState {
  const title = input.title.trim()
  if (!title) throw new Error('Укажите название задачи')
  if (title.length > 100) throw new Error('Название не длиннее 100 символов')
  const dueDate = input.dueDate.trim()
  if (!isValidDate(dueDate)) throw new Error('Дата в формате ГГГГ-ММ-ДД')
  const contactId = input.contactId ?? null
  if (contactId !== null && !state.contacts.some((item) => item.id === contactId)) {
    throw new Error('Контакт не найден')
  }
  const task: Task = {
    id: state.nextId,
    title,
    dueDate,
    contactId,
    done: false,
    createdAt: now,
  }
  return { ...state, isDemo: false, tasks: [...state.tasks, task], nextId: state.nextId + 1 }
}

export function deleteContact(state: CrmState, id: number): CrmState {
  return {
    ...state,
    isDemo: false,
    contacts: state.contacts.filter((item) => item.id !== id),
    deals: state.deals.map((deal) => (deal.contactId === id ? { ...deal, contactId: null } : deal)),
    tasks: state.tasks.map((task) => (task.contactId === id ? { ...task, contactId: null } : task)),
  }
}

export function deleteDeal(state: CrmState, id: number): CrmState {
  return { ...state, isDemo: false, deals: state.deals.filter((item) => item.id !== id) }
}

export function deleteTask(state: CrmState, id: number): CrmState {
  return { ...state, isDemo: false, tasks: state.tasks.filter((item) => item.id !== id) }
}

export function setDealStage(state: CrmState, id: number, stage: DealStage): CrmState {
  if (!isDealStage(stage)) throw new Error('Неизвестный этап сделки')
  return {
    ...state,
    isDemo: false,
    deals: state.deals.map((deal) => (deal.id === id ? { ...deal, stage } : deal)),
  }
}

/** Сдвигает сделку на соседний этап воронки; за границами списка ничего не меняет. */
export function shiftDealStage(state: CrmState, id: number, delta: number): CrmState {
  const deal = state.deals.find((item) => item.id === id)
  if (!deal) return state
  const index = STAGES.findIndex((stage) => stage.id === deal.stage)
  const next = STAGES[index + delta]
  if (!next) return state
  return setDealStage(state, id, next.id)
}

export function toggleTask(state: CrmState, id: number): CrmState {
  return {
    ...state,
    isDemo: false,
    tasks: state.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
  }
}

export function clearState(): CrmState {
  return createEmptyState()
}

export function contactName(contacts: Contact[], id: number | null): string | null {
  if (id === null) return null
  return contacts.find((contact) => contact.id === id)?.name ?? null
}

export interface CrmMetrics {
  contacts: number
  openDeals: number
  pipelineAmount: number
  wonAmount: number
  wonCount: number
  lostCount: number
  winRate: number
  openTasks: number
  overdueTasks: number
}

export function computeMetrics(state: CrmState, today: string = todayIso()): CrmMetrics {
  const openDeals = state.deals.filter((deal) => OPEN_STAGES.includes(deal.stage))
  const wonDeals = state.deals.filter((deal) => deal.stage === 'won')
  const lostCount = state.deals.filter((deal) => deal.stage === 'lost').length
  const closedCount = wonDeals.length + lostCount
  const openTasks = state.tasks.filter((task) => !task.done)
  return {
    contacts: state.contacts.length,
    openDeals: openDeals.length,
    pipelineAmount: round2(openDeals.reduce((sum, deal) => sum + deal.amount, 0)),
    wonAmount: round2(wonDeals.reduce((sum, deal) => sum + deal.amount, 0)),
    wonCount: wonDeals.length,
    lostCount,
    winRate: closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 100) : 0,
    openTasks: openTasks.length,
    overdueTasks: openTasks.filter((task) => task.dueDate < today).length,
  }
}

export interface StageSummary {
  stage: StageDefinition
  count: number
  amount: number
}

export function stageSummaries(state: CrmState): StageSummary[] {
  return STAGES.map((stage) => {
    const deals = state.deals.filter((deal) => deal.stage === stage.id)
    return {
      stage,
      count: deals.length,
      amount: round2(deals.reduce((sum, deal) => sum + deal.amount, 0)),
    }
  })
}

export function filterContacts(contacts: Contact[], query: string): Contact[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return contacts
  return contacts.filter((contact) =>
    [contact.name, contact.company, contact.role, contact.email, contact.phone].some((value) =>
      value.toLowerCase().includes(needle),
    ),
  )
}

export function filterTasks(tasks: Task[], filter: TaskFilter): Task[] {
  if (filter === 'open') return tasks.filter((task) => !task.done)
  if (filter === 'done') return tasks.filter((task) => task.done)
  return tasks
}

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1
    if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate)
    return a.id - b.id
  })
}

export function dealsForContact(deals: Deal[], contactId: number): Deal[] {
  return deals.filter((deal) => deal.contactId === contactId)
}

export function createDemoState(now: Date = new Date()): CrmState {
  const nowMs = now.getTime()
  const today = todayIso(now)
  let state = createEmptyState()
  const addC = (input: ContactInput) => {
    state = addContact(state, input, nowMs)
    return state.contacts[state.contacts.length - 1].id
  }
  const addD = (input: DealInput) => {
    state = addDeal(state, input, nowMs)
  }
  const addT = (input: TaskInput) => {
    state = addTask(state, input, nowMs)
  }

  const anna = addC({ name: 'Анна Смирнова', company: 'ООО «Северный ветер»', role: 'Директор по закупкам', email: 'anna@severny.ru', phone: '+7 916 000-11-22' })
  const ilya = addC({ name: 'Илья Петров', company: 'ТехноЛаб', role: 'CTO', email: 'ilya@technolab.ru', phone: '+7 903 000-22-33' })
  const maria = addC({ name: 'Мария Ким', company: 'Ромашка Ритейл', role: 'Руководитель маркетинга', email: 'maria@romashka.ru', phone: '+7 925 000-33-44' })
  const dmitry = addC({ name: 'Дмитрий Орлов', company: 'Финтех Плюс', role: 'Продакт-менеджер', email: 'dmitry@finplus.ru', phone: '+7 911 000-44-55' })
  const olga = addC({ name: 'Ольга Волкова', company: 'Студия «Пиксель»', role: 'Основатель', email: 'olga@pixel.studio', phone: '+7 921 000-55-66' })
  const sergey = addC({ name: 'Сергей Лебедев', company: 'Логистика 24', role: 'Операционный директор', email: 'sergey@log24.ru', phone: '+7 926 000-66-77' })

  addD({ title: 'CRM для отдела продаж', contactId: anna, amount: 450_000, stage: 'negotiation', note: 'Обсудили интеграцию с 1С' })
  addD({ title: 'Внедрение KPI-дашборда', contactId: ilya, amount: 280_000, stage: 'proposal', note: 'КП отправлено' })
  addD({ title: 'Сайт для ритейла', contactId: maria, amount: 180_000, stage: 'new', note: 'Заявка с сайта' })
  addD({ title: 'Мобильное приложение', contactId: dmitry, amount: 620_000, stage: 'proposal', note: 'Ждём ответа юристов' })
  addD({ title: 'Брендинг и дизайн-система', contactId: olga, amount: 150_000, stage: 'won', note: 'Оплата получена' })
  addD({ title: 'Автоматизация склада', contactId: sergey, amount: 390_000, stage: 'negotiation', note: 'Нужна оценка сроков' })
  addD({ title: 'Партнёрская программа', contactId: maria, amount: 90_000, stage: 'lost', note: 'Выбрали другого подрядчика' })

  addT({ title: 'Позвонить Анне и уточнить бюджет', dueDate: addDaysIso(today, -1), contactId: anna })
  addT({ title: 'Отправить КП Илье', dueDate: addDaysIso(today, 1), contactId: ilya })
  addT({ title: 'Встреча с Дмитрием по срокам', dueDate: addDaysIso(today, 2), contactId: dmitry })
  addT({ title: 'Подготовить договор с Ольгой', dueDate: addDaysIso(today, -2), contactId: olga })
  addT({ title: 'Собрать требования по складу', dueDate: addDaysIso(today, 4), contactId: sergey })
  const doneTask = state.tasks.find((task) => task.title.startsWith('Подготовить договор'))
  if (doneTask) state = toggleTask(state, doneTask.id)

  return { ...state, isDemo: true }
}

export function validateStateShape(raw: unknown): raw is CrmState {
  if (typeof raw !== 'object' || raw === null) return false
  const candidate = raw as Record<string, unknown>
  return (
    candidate.version === STATE_VERSION &&
    typeof candidate.isDemo === 'boolean' &&
    Array.isArray(candidate.contacts) &&
    Array.isArray(candidate.deals) &&
    Array.isArray(candidate.tasks) &&
    typeof candidate.nextId === 'number'
  )
}

export { stageDefinition }
