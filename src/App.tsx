import { useMemo, useState, type FormEvent } from 'react'
import {
  addContact,
  addDeal,
  addTask,
  clearState,
  computeMetrics,
  contactName,
  createDemoState,
  dealsForContact,
  deleteContact,
  deleteDeal,
  deleteTask,
  filterContacts,
  filterTasks,
  formatDate,
  formatMoney,
  parseAmount,
  setDealStage,
  shiftDealStage,
  sortTasks,
  stageSummaries,
  todayIso,
  toggleTask,
} from './domain/crm'
import { getBrowserStorage, loadState, saveState } from './data/crmRepository'
import {
  STAGES,
  type Contact,
  type ContactInput,
  type CrmState,
  type Deal,
  type DealInput,
  type DealStage,
  type Task,
  type TaskFilter,
  type TaskInput,
} from './domain/types'
import {
  AlertIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ContactIcon,
  DealIcon,
  OverviewIcon,
  PlusIcon,
  SearchIcon,
  TaskIcon,
  TrashIcon,
} from './ui/icons'

type View = 'overview' | 'contacts' | 'deals' | 'tasks'

const VIEWS: Array<{ id: View; label: string; icon: typeof OverviewIcon }> = [
  { id: 'overview', label: 'Обзор', icon: OverviewIcon },
  { id: 'contacts', label: 'Контакты', icon: ContactIcon },
  { id: 'deals', label: 'Сделки', icon: DealIcon },
  { id: 'tasks', label: 'Задачи', icon: TaskIcon },
]

const STAGE_CLASS: Record<DealStage, string> = {
  new: 'stage--new',
  negotiation: 'stage--negotiation',
  proposal: 'stage--proposal',
  won: 'stage--won',
  lost: 'stage--lost',
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Не удалось сохранить запись'
}

function StageBadge({ stage }: { stage: DealStage }) {
  const definition = STAGES.find((item) => item.id === stage) ?? STAGES[0]
  return <span className={`badge ${STAGE_CLASS[stage]}`}>{definition.label}</span>
}

export default function App() {
  const [state, setState] = useState<CrmState>(() => loadState(getBrowserStorage()))
  const [view, setView] = useState<View>('overview')
  const [contactQuery, setContactQuery] = useState('')
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all')
  const [form, setForm] = useState<'contact' | 'deal' | 'task' | null>(null)
  const [dealContactId, setDealContactId] = useState<number | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const metrics = useMemo(() => computeMetrics(state), [state])
  const stages = useMemo(() => stageSummaries(state), [state])
  const today = todayIso()
  const empty = state.contacts.length === 0 && state.deals.length === 0 && state.tasks.length === 0

  const commit = (next: CrmState) => {
    setState(next)
    saveState(next, getBrowserStorage())
  }

  const openForm = (kind: 'contact' | 'deal' | 'task', contactId: number | null = null) => {
    setDealContactId(kind === 'deal' ? contactId : null)
    setForm(kind)
    setConfirmReset(false)
  }

  const handleAddContact = (input: ContactInput) => {
    const next = addContact(state, input)
    commit(next)
    setForm(null)
  }

  const handleAddDeal = (input: DealInput) => {
    const next = addDeal(state, input)
    commit(next)
    setDealContactId(null)
    setForm(null)
  }

  const handleAddTask = (input: TaskInput) => {
    const next = addTask(state, input)
    commit(next)
    setForm(null)
  }

  const loadDemo = () => {
    commit(createDemoState())
    setForm(null)
    setConfirmReset(false)
    setView('overview')
  }

  const reset = () => {
    commit(clearState())
    setForm(null)
    setConfirmReset(false)
    setView('overview')
  }

  return (
    <div className="app">
      <div className="ambient" aria-hidden="true" />

      <header className="topbar">
        <a
          className="brand"
          href="./"
          onClick={(event) => {
            event.preventDefault()
            setView('overview')
          }}
          aria-label="CRM — на главную"
        >
          <span className="brand__mark" aria-hidden="true">CRM</span>
          <span className="brand__text">
            <strong>CRM</strong>
            <small>контакты · сделки · задачи</small>
          </span>
        </a>
        <div className="topbar__meta">
          <span className="topbar__pulse" aria-hidden="true" />
          офлайн-first · данные в браузере
        </div>
      </header>

      <nav className="views" aria-label="Разделы CRM">
        {VIEWS.map((item) => {
          const Icon = item.icon
          const count =
            item.id === 'contacts' ? state.contacts.length
            : item.id === 'deals' ? state.deals.length
            : item.id === 'tasks' ? state.tasks.filter((task) => !task.done).length
            : 0
          return (
            <button
              key={item.id}
              type="button"
              className={`views__item${view === item.id ? ' is-active' : ''}`}
              aria-current={view === item.id ? 'page' : undefined}
              onClick={() => {
                setView(item.id)
                setForm(null)
              }}
            >
              <Icon width={15} height={15} />
              {item.label}
              {count > 0 && <span className="views__badge">{count}</span>}
            </button>
          )
        })}
      </nav>

      <main className="main">
        {empty && (
          <section className="panel panel--intro" aria-labelledby="intro-title">
            <div>
              <p className="eyebrow">чистый старт</p>
              <h2 id="intro-title">Данных пока нет · 0 контактов, 0 сделок</h2>
              <p>
                Добавьте первый контакт или загрузите демо-набор: шесть клиентов, семь сделок
                на разных этапах и задачи на неделю.
              </p>
            </div>
            <div className="panel__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  openForm('contact')
                  setView('contacts')
                }}
              >
                <PlusIcon width={16} height={16} /> Добавить контакт
              </button>
              <button type="button" className="btn btn--ghost" onClick={loadDemo}>Загрузить демо</button>
            </div>
          </section>
        )}

        {state.isDemo && !empty && (
          <section className="banner" aria-label="Демо-режим">
            <span className="banner__icon"><AlertIcon width={17} height={17} /></span>
            <div className="banner__text">
              <strong>Демо-режим</strong>
              <span>Данные учебные. Изменения сохраняются в этом браузере.</span>
            </div>
            <div className="banner__actions">
              <button type="button" className="btn btn--ghost btn--small" onClick={loadDemo}>Обновить демо</button>
              {confirmReset ? (
                <>
                  <button type="button" className="btn btn--primary btn--small" onClick={reset}>Да, очистить</button>
                  <button type="button" className="btn btn--ghost btn--small" onClick={() => setConfirmReset(false)}>Отмена</button>
                </>
              ) : (
                <button type="button" className="btn btn--ghost btn--small" onClick={() => setConfirmReset(true)}>Начать с нуля</button>
              )}
            </div>
          </section>
        )}

        {!empty && !state.isDemo && (
          <div className="toolbar toolbar--quiet">
            <span>Всё сохраняется автоматически в этом браузере</span>
            {confirmReset ? (
              <span className="toolbar__confirm">
                Очистить все данные?
                <button type="button" className="btn btn--primary btn--small" onClick={reset}>Да, очистить</button>
                <button type="button" className="btn btn--ghost btn--small" onClick={() => setConfirmReset(false)}>Отмена</button>
              </span>
            ) : (
              <button type="button" className="btn btn--ghost btn--small" onClick={() => setConfirmReset(true)}>Очистить всё</button>
            )}
          </div>
        )}

        {view === 'overview' && (
          <OverviewView
            state={state}
            metrics={metrics}
            stages={stages}
            today={today}
            onOpenDeals={() => setView('deals')}
            onOpenTasks={() => setView('tasks')}
            onToggleTask={(id) => commit(toggleTask(state, id))}
            onAddDeal={() => openForm('deal')}
          />
        )}

        {view === 'contacts' && (
          <ContactsView
            contacts={filterContacts(state.contacts, contactQuery)}
            allCount={state.contacts.length}
            query={contactQuery}
            onQueryChange={setContactQuery}
            deals={state.deals}
            formOpen={form === 'contact'}
            onOpenForm={() => openForm('contact')}
            onCloseForm={() => setForm(null)}
            onSubmit={handleAddContact}
            onDelete={(id) => commit(deleteContact(state, id))}
            onAddDeal={(contactId) => {
              openForm('deal', contactId)
              setView('deals')
              window.setTimeout(() => {
                document.getElementById('deal-title')?.focus()
              }, 0)
            }}
          />
        )}

        {view === 'deals' && (
          <DealsView
            state={state}
            stages={stages}
            formOpen={form === 'deal'}
            initialContactId={dealContactId}
            onOpenForm={() => openForm('deal')}
            onCloseForm={() => setForm(null)}
            onSubmit={handleAddDeal}
            onShift={(id, delta) => commit(shiftDealStage(state, id, delta))}
            onStage={(id, stage) => commit(setDealStage(state, id, stage))}
            onDelete={(id) => commit(deleteDeal(state, id))}
          />
        )}

        {view === 'tasks' && (
          <TasksView
            tasks={sortTasks(filterTasks(state.tasks, taskFilter))}
            contacts={state.contacts}
            filter={taskFilter}
            onFilter={setTaskFilter}
            today={today}
            formOpen={form === 'task'}
            onOpenForm={() => openForm('task')}
            onCloseForm={() => setForm(null)}
            onSubmit={handleAddTask}
            onToggle={(id) => commit(toggleTask(state, id))}
            onDelete={(id) => commit(deleteTask(state, id))}
          />
        )}
      </main>

      <footer className="footer">
        <span>CRM · портфолио-проект</span>
        <span>React + TypeScript · localStorage · без бэкенда</span>
      </footer>
    </div>
  )
}

interface OverviewProps {
  state: CrmState
  metrics: ReturnType<typeof computeMetrics>
  stages: ReturnType<typeof stageSummaries>
  today: string
  onOpenDeals: () => void
  onOpenTasks: () => void
  onToggleTask: (id: number) => void
  onAddDeal: () => void
}

function OverviewView({ state, metrics, stages, today, onOpenDeals, onOpenTasks, onToggleTask, onAddDeal }: OverviewProps) {
  const recentDeals = [...state.deals].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5)
  const nextTasks = sortTasks(state.tasks).slice(0, 5)
  const maxStageAmount = Math.max(1, ...stages.map((stage) => stage.amount))

  return (
    <div className="stack">
      <section className="stats" aria-label="Ключевые показатели">
        <StatCard label="Контакты" value={String(metrics.contacts)} hint="клиентов в базе" />
        <StatCard label="Открытые сделки" value={String(metrics.openDeals)} hint={formatMoney(metrics.pipelineAmount)} accent="cyan" />
        <StatCard label="Выиграно" value={formatMoney(metrics.wonAmount)} hint={`${metrics.wonCount} сделок · winrate ${metrics.winRate}%`} accent="mint" />
        <StatCard
          label="Задачи"
          value={String(metrics.openTasks)}
          hint={metrics.overdueTasks > 0 ? `${metrics.overdueTasks} просрочено` : 'всё в срок'}
          accent={metrics.overdueTasks > 0 ? 'pink' : 'gold'}
        />
      </section>

      <section className="panel" aria-labelledby="pipeline-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">воронка</p>
            <h2 id="pipeline-title">Сделки по этапам</h2>
          </div>
          <button type="button" className="btn btn--ghost btn--small" onClick={onOpenDeals}>Открыть доску</button>
        </div>
        <div className="pipeline">
          {stages.map(({ stage, count, amount }) => (
            <div className="pipeline__row" key={stage.id}>
              <div className="pipeline__label">
                <span className={`dot ${STAGE_CLASS[stage.id]}`} aria-hidden="true" />
                <span>{stage.label}</span>
                <small>{count} шт.</small>
              </div>
              <div className="pipeline__track" aria-hidden="true">
                <span
                  className={`pipeline__fill ${STAGE_CLASS[stage.id]}`}
                  style={{ width: amount > 0 ? `${Math.max(3, Math.round((amount / maxStageAmount) * 100))}%` : '0%' }}
                />
              </div>
              <span className="pipeline__amount">{formatMoney(amount)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="split">
        <section className="panel" aria-labelledby="recent-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">последние</p>
              <h2 id="recent-title">Сделки</h2>
            </div>
            <button type="button" className="btn btn--primary btn--small" onClick={onAddDeal}>
              <PlusIcon width={15} height={15} /> Сделка
            </button>
          </div>
          {recentDeals.length === 0 ? (
            <EmptyNote title="Сделок пока нет" text="Добавьте первую сделку или загрузите демо." />
          ) : (
            <ul className="rows">
              {recentDeals.map((deal) => (
                <li className="row" key={deal.id}>
                  <div className="row__main">
                    <strong>{deal.title}</strong>
                    <span>{contactName(state.contacts, deal.contactId) ?? 'Без контакта'}</span>
                  </div>
                  <span className="row__amount">{formatMoney(deal.amount)}</span>
                  <StageBadge stage={deal.stage} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="tasks-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">на неделю</p>
              <h2 id="tasks-title">Задачи</h2>
            </div>
            <button type="button" className="btn btn--ghost btn--small" onClick={onOpenTasks}>Все задачи</button>
          </div>
          {nextTasks.length === 0 ? (
            <EmptyNote title="Задач нет" text="Поставьте задачу, чтобы не забыть следующий шаг." />
          ) : (
            <ul className="rows">
              {nextTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  contact={contactName(state.contacts, task.contactId)}
                  today={today}
                  onToggle={() => onToggleTask(task.id)}
                  onDelete={undefined}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function StatCard({ label, value, hint, accent = 'cyan' }: { label: string; value: string; hint: string; accent?: 'cyan' | 'mint' | 'pink' | 'gold' }) {
  return (
    <article className={`stat stat--${accent}`}>
      <span className="stat__label">{label}</span>
      <strong className="stat__value">{value}</strong>
      <span className="stat__hint">{hint}</span>
    </article>
  )
}

interface ContactsProps {
  contacts: Contact[]
  allCount: number
  query: string
  onQueryChange: (value: string) => void
  deals: Deal[]
  formOpen: boolean
  onOpenForm: () => void
  onCloseForm: () => void
  onSubmit: (input: ContactInput) => void
  onDelete: (id: number) => void
  onAddDeal: (contactId: number) => void
}

function ContactsView({ contacts, allCount, query, onQueryChange, deals, formOpen, onOpenForm, onCloseForm, onSubmit, onDelete, onAddDeal }: ContactsProps) {
  return (
    <div className="stack">
      <div className="toolbar">
        <label className="search">
          <SearchIcon width={16} height={16} />
          <span className="sr-only">Поиск контактов</span>
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Имя, компания, email или телефон"
          />
        </label>
        <button type="button" className="btn btn--primary" onClick={onOpenForm}>
          <PlusIcon width={16} height={16} /> Добавить контакт
        </button>
      </div>

      {formOpen && <ContactForm onSubmit={onSubmit} onClose={onCloseForm} />}

      <section className="panel" aria-labelledby="contacts-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">база</p>
            <h2 id="contacts-title">Контакты</h2>
          </div>
          <span className="counter">{contacts.length} из {allCount}</span>
        </div>
        {contacts.length === 0 ? (
          <EmptyNote
            title={allCount === 0 ? 'Контактов пока нет' : 'Ничего не найдено'}
            text={allCount === 0 ? 'Добавьте первого клиента — сделки и задачи можно будет привязать к нему.' : 'Попробуйте изменить поисковый запрос.'}
          />
        ) : (
          <div className="contact-grid">
            {contacts.map((contact) => {
              const contactDeals = dealsForContact(deals, contact.id)
              const total = contactDeals.reduce((sum, deal) => sum + deal.amount, 0)
              return (
                <article className="contact-card" key={contact.id}>
                  <div className="contact-card__head">
                    <span className="avatar" aria-hidden="true">{initials(contact.name)}</span>
                    <div className="contact-card__title">
                      <h3>{contact.name}</h3>
                      <p>{[contact.role, contact.company].filter(Boolean).join(' · ') || 'Без компании'}</p>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Удалить контакт: ${contact.name}`}
                      title="Удалить контакт"
                      onClick={() => onDelete(contact.id)}
                    >
                      <TrashIcon width={16} height={16} />
                    </button>
                  </div>
                  <div className="contact-card__links">
                    {contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}
                    {contact.phone && <a href={`tel:${contact.phone.replace(/\s+/g, '')}`}>{contact.phone}</a>}
                    {!contact.email && !contact.phone && <span className="muted">Контакты не указаны</span>}
                  </div>
                  <div className="contact-card__foot">
                    <span>{contactDeals.length} сделок · {formatMoney(total)}</span>
                    <button type="button" className="btn btn--ghost btn--small" onClick={() => onAddDeal(contact.id)}>
                      <PlusIcon width={14} height={14} /> Сделка
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

interface DealsProps {
  state: CrmState
  stages: ReturnType<typeof stageSummaries>
  formOpen: boolean
  initialContactId: number | null
  onOpenForm: () => void
  onCloseForm: () => void
  onSubmit: (input: DealInput) => void
  onShift: (id: number, delta: number) => void
  onStage: (id: number, stage: DealStage) => void
  onDelete: (id: number) => void
}

function DealsView({ state, stages, formOpen, initialContactId, onOpenForm, onCloseForm, onSubmit, onShift, onStage, onDelete }: DealsProps) {
  return (
    <div className="stack">
      <div className="toolbar">
        <div>
          <p className="eyebrow">воронка продаж</p>
          <h2 className="toolbar__title">Сделки</h2>
        </div>
        <button type="button" className="btn btn--primary" onClick={onOpenForm}>
          <PlusIcon width={16} height={16} /> Добавить сделку
        </button>
      </div>

      {formOpen && <DealForm contacts={state.contacts} initialContactId={initialContactId} onSubmit={onSubmit} onClose={onCloseForm} />}

      <div className="board" role="list" aria-label="Доска сделок">
        {STAGES.map((stage, stageIndex) => {
          const deals = state.deals.filter((deal) => deal.stage === stage.id)
          const summary = stages.find((item) => item.stage.id === stage.id)
          return (
            <section className={`column ${STAGE_CLASS[stage.id]}`} key={stage.id} role="listitem" aria-labelledby={`stage-${stage.id}`}>
              <header className="column__head">
                <div>
                  <h3 id={`stage-${stage.id}`}>{stage.label}</h3>
                  <p>{stage.hint}</p>
                </div>
                <span className="counter">{deals.length}</span>
              </header>
              <p className="column__sum">{formatMoney(summary?.amount ?? 0)}</p>
              <div className="column__cards">
                {deals.length === 0 ? (
                  <p className="column__empty">Пока пусто</p>
                ) : (
                  deals.map((deal) => (
                    <DealCard
                      key={deal.id}
                      deal={deal}
                      contact={contactName(state.contacts, deal.contactId)}
                      stageIndex={stageIndex}
                      onShift={(delta) => onShift(deal.id, delta)}
                      onStage={(next) => onStage(deal.id, next)}
                      onDelete={() => onDelete(deal.id)}
                    />
                  ))
                )}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function DealCard({ deal, contact, stageIndex, onShift, onStage, onDelete }: {
  deal: Deal
  contact: string | null
  stageIndex: number
  onShift: (delta: number) => void
  onStage: (stage: DealStage) => void
  onDelete: () => void
}) {
  return (
    <article className="deal-card">
      <div className="deal-card__top">
        <h4>{deal.title}</h4>
        <button type="button" className="icon-btn" aria-label={`Удалить сделку: ${deal.title}`} onClick={onDelete}>
          <TrashIcon width={15} height={15} />
        </button>
      </div>
      <p className="deal-card__contact">{contact ?? 'Без контакта'}</p>
      <p className="deal-card__amount">{formatMoney(deal.amount)}</p>
      {deal.note && <p className="deal-card__note">{deal.note}</p>}
      <div className="deal-card__actions">
        <button
          type="button"
          className="icon-btn"
          aria-label={`Вернуть сделку «${deal.title}» на предыдущий этап`}
          disabled={stageIndex === 0}
          onClick={() => onShift(-1)}
        >
          <ArrowLeftIcon width={15} height={15} />
        </button>
        <label className="stage-select">
          <span className="sr-only">Этап сделки «{deal.title}»</span>
          <select value={deal.stage} onChange={(event) => onStage(event.target.value as DealStage)}>
            {STAGES.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
          </select>
        </label>
        <button
          type="button"
          className="icon-btn"
          aria-label={`Перевести сделку «${deal.title}» на следующий этап`}
          disabled={stageIndex === STAGES.length - 1}
          onClick={() => onShift(1)}
        >
          <ArrowRightIcon width={15} height={15} />
        </button>
      </div>
    </article>
  )
}

interface TasksProps {
  tasks: Task[]
  contacts: Contact[]
  filter: TaskFilter
  onFilter: (filter: TaskFilter) => void
  today: string
  formOpen: boolean
  onOpenForm: () => void
  onCloseForm: () => void
  onSubmit: (input: TaskInput) => void
  onToggle: (id: number) => void
  onDelete: (id: number) => void
}

function TasksView({ tasks, contacts, filter, onFilter, today, formOpen, onOpenForm, onCloseForm, onSubmit, onToggle, onDelete }: TasksProps) {
  return (
    <div className="stack">
      <div className="toolbar">
        <div>
          <p className="eyebrow">следующие шаги</p>
          <h2 className="toolbar__title">Задачи</h2>
        </div>
        <button type="button" className="btn btn--primary" onClick={onOpenForm}>
          <PlusIcon width={16} height={16} /> Добавить задачу
        </button>
      </div>

      {formOpen && <TaskForm contacts={contacts} onSubmit={onSubmit} onClose={onCloseForm} />}

      <div className="segmented" role="group" aria-label="Фильтр задач">
        {([['all', 'Все'], ['open', 'Открытые'], ['done', 'Выполненные']] as Array<[TaskFilter, string]>).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={filter === id ? 'is-active' : ''}
            aria-pressed={filter === id}
            onClick={() => onFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="panel" aria-labelledby="task-list-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">список</p>
            <h2 id="task-list-title">Задачи</h2>
          </div>
          <span className="counter">{tasks.length} шт.</span>
        </div>
        {tasks.length === 0 ? (
          <EmptyNote title="Задач нет" text="Добавьте задачу с датой — она появится в обзоре и напомнит о следующем шаге." />
        ) : (
          <ul className="rows rows--tasks">
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                contact={contactName(contacts, task.contactId)}
                today={today}
                onToggle={() => onToggle(task.id)}
                onDelete={() => onDelete(task.id)}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function TaskRow({ task, contact, today, onToggle, onDelete }: {
  task: Task
  contact: string | null
  today: string
  onToggle: () => void
  onDelete?: () => void
}) {
  const overdue = !task.done && task.dueDate < today
  return (
    <li className={`row row--task${task.done ? ' is-done' : ''}${overdue ? ' is-overdue' : ''}`}>
      <label className="check">
        <input type="checkbox" checked={task.done} onChange={onToggle} />
        <span className="sr-only">Выполнено: {task.title}</span>
      </label>
      <div className="row__main">
        <strong>{task.title}</strong>
        <span>
          до {formatDate(task.dueDate)}
          {overdue ? ' · просрочено' : ''}
          {contact ? ` · ${contact}` : ''}
        </span>
      </div>
      {onDelete && (
        <button type="button" className="icon-btn" aria-label={`Удалить задачу: ${task.title}`} onClick={onDelete}>
          <TrashIcon width={15} height={15} />
        </button>
      )}
    </li>
  )
}

function ContactForm({ onSubmit, onClose }: { onSubmit: (input: ContactInput) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      onSubmit({ name, company, role, email, phone })
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  return (
    <form className="panel form" onSubmit={submit} aria-labelledby="contact-form-title">
      <div className="section-head">
        <div>
          <p className="eyebrow">новая запись</p>
          <h2 id="contact-form-title">Добавить контакт</h2>
        </div>
        <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>Закрыть</button>
      </div>
      <div className="form__grid">
        <label>
          <span>Имя *</span>
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} autoFocus required />
        </label>
        <label>
          <span>Компания</span>
          <input value={company} onChange={(event) => setCompany(event.target.value)} maxLength={80} />
        </label>
        <label>
          <span>Должность</span>
          <input value={role} onChange={(event) => setRole(event.target.value)} maxLength={60} />
        </label>
        <label>
          <span>Email</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={100} />
        </label>
        <label>
          <span>Телефон</span>
          <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} />
        </label>
      </div>
      {error && <p className="form__error" role="alert">{error}</p>}
      <div className="form__actions">
        <button type="submit" className="btn btn--primary">Сохранить контакт</button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Отмена</button>
      </div>
    </form>
  )
}

function DealForm({ contacts, initialContactId, onSubmit, onClose }: { contacts: Contact[]; initialContactId: number | null; onSubmit: (input: DealInput) => void; onClose: () => void }) {
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [contactId, setContactId] = useState(initialContactId === null ? '' : String(initialContactId))
  const [stage, setStage] = useState<DealStage>('new')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = parseAmount(amount)
    if (parsed === null) {
      setError('Сумма должна быть больше нуля (до 1 000 000 000 000)')
      return
    }
    try {
      onSubmit({
        title,
        amount: parsed,
        contactId: contactId ? Number(contactId) : null,
        stage,
        note,
      })
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  return (
    <form className="panel form" onSubmit={submit} aria-labelledby="deal-form-title">
      <div className="section-head">
        <div>
          <p className="eyebrow">новая запись</p>
          <h2 id="deal-form-title">Добавить сделку</h2>
        </div>
        <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>Закрыть</button>
      </div>
      <div className="form__grid">
        <label className="form__wide">
          <span>Название *</span>
          <input id="deal-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} autoFocus required />
        </label>
        <label>
          <span>Сумма, ₽ *</span>
          <input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="150 000" required />
        </label>
        <label>
          <span>Контакт</span>
          <select value={contactId} onChange={(event) => setContactId(event.target.value)}>
            <option value="">Без контакта</option>
            {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.name}</option>)}
          </select>
        </label>
        <label>
          <span>Этап</span>
          <select value={stage} onChange={(event) => setStage(event.target.value as DealStage)}>
            {STAGES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="form__wide">
          <span>Комментарий</span>
          <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={120} />
        </label>
      </div>
      {error && <p className="form__error" role="alert">{error}</p>}
      <div className="form__actions">
        <button type="submit" className="btn btn--primary">Сохранить сделку</button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Отмена</button>
      </div>
    </form>
  )
}

function TaskForm({ contacts, onSubmit, onClose }: { contacts: Contact[]; onSubmit: (input: TaskInput) => void; onClose: () => void }) {
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState(todayIso())
  const [contactId, setContactId] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      onSubmit({ title, dueDate, contactId: contactId ? Number(contactId) : null })
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  return (
    <form className="panel form" onSubmit={submit} aria-labelledby="task-form-title">
      <div className="section-head">
        <div>
          <p className="eyebrow">новая запись</p>
          <h2 id="task-form-title">Добавить задачу</h2>
        </div>
        <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>Закрыть</button>
      </div>
      <div className="form__grid">
        <label className="form__wide">
          <span>Задача *</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} autoFocus required />
        </label>
        <label>
          <span>Срок *</span>
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} required />
        </label>
        <label>
          <span>Контакт</span>
          <select value={contactId} onChange={(event) => setContactId(event.target.value)}>
            <option value="">Без контакта</option>
            {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.name}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="form__error" role="alert">{error}</p>}
      <div className="form__actions">
        <button type="submit" className="btn btn--primary">Сохранить задачу</button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Отмена</button>
      </div>
    </form>
  )
}

function EmptyNote({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-note">
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  )
}
