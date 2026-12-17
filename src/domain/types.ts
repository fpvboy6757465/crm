export type DealStage = 'new' | 'negotiation' | 'proposal' | 'won' | 'lost'

export interface StageDefinition {
  id: DealStage
  label: string
  hint: string
  open: boolean
}

export const STAGES: StageDefinition[] = [
  { id: 'new', label: 'Новая', hint: 'первый контакт', open: true },
  { id: 'negotiation', label: 'Переговоры', hint: 'обсуждаем условия', open: true },
  { id: 'proposal', label: 'Предложение', hint: 'ждём решения', open: true },
  { id: 'won', label: 'Успех', hint: 'сделка закрыта', open: false },
  { id: 'lost', label: 'Провал', hint: 'не сложилось', open: false },
]

export const OPEN_STAGES: DealStage[] = ['new', 'negotiation', 'proposal']

export function isDealStage(value: unknown): value is DealStage {
  return value === 'new' || value === 'negotiation' || value === 'proposal' || value === 'won' || value === 'lost'
}

export function stageDefinition(stage: DealStage): StageDefinition {
  return STAGES.find((item) => item.id === stage) ?? STAGES[0]
}

export interface Contact {
  id: number
  name: string
  company: string
  role: string
  email: string
  phone: string
  createdAt: number
}

export interface Deal {
  id: number
  title: string
  contactId: number | null
  amount: number
  stage: DealStage
  note: string
  createdAt: number
}

export interface Task {
  id: number
  title: string
  dueDate: string
  contactId: number | null
  done: boolean
  createdAt: number
}

export interface CrmState {
  version: number
  isDemo: boolean
  contacts: Contact[]
  deals: Deal[]
  tasks: Task[]
  nextId: number
}

export interface ContactInput {
  name: string
  company?: string
  role?: string
  email?: string
  phone?: string
}

export interface DealInput {
  title: string
  contactId?: number | null
  amount: number
  stage?: DealStage
  note?: string
}

export interface TaskInput {
  title: string
  dueDate: string
  contactId?: number | null
}

export type TaskFilter = 'all' | 'open' | 'done'
