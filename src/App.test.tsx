import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { STORAGE_KEY } from './data/crmRepository'
import type { CrmState } from './domain/types'

beforeEach(() => {
  localStorage.clear()
})

function stored(): CrmState {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as CrmState
}

describe('CRM App', () => {
  it('стартует пустой и загружает демо-набор по кнопке', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Данных пока нет · 0 контактов, 0 сделок' })).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Загрузить демо' })[0])
    expect(screen.getByText('Демо-режим')).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: 'Разделы CRM' })).getByRole('button', { name: /Контакты/ })).toHaveTextContent('6')
    expect(screen.getByRole('heading', { name: 'Сделки по этапам' })).toBeInTheDocument()
    expect(screen.getByText('CRM для отдела продаж')).toBeInTheDocument()
    expect(screen.getByText('Мобильное приложение')).toBeInTheDocument()

    await waitFor(() => {
      expect(stored().isDemo).toBe(true)
      expect(stored().contacts).toHaveLength(6)
      expect(stored().deals).toHaveLength(7)
    })
  })

  it('добавляет контакт, сделку с выбранным контактом и задачу', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getAllByRole('button', { name: 'Добавить контакт' })[0])
    const contactForm = screen.getByRole('heading', { name: 'Добавить контакт' }).closest('form')!
    await user.type(within(contactForm).getByLabelText('Имя *'), '   ')
    await user.click(within(contactForm).getByRole('button', { name: 'Сохранить контакт' }))
    expect(within(contactForm).getByRole('alert')).toHaveTextContent('Укажите имя контакта')
    await user.clear(within(contactForm).getByLabelText('Имя *'))

    await user.type(within(contactForm).getByLabelText('Имя *'), 'Анна Тестова')
    await user.type(within(contactForm).getByLabelText('Компания'), 'Тест-Компани')
    await user.type(within(contactForm).getByLabelText('Email'), 'anna@test.ru')
    await user.click(within(contactForm).getByRole('button', { name: 'Сохранить контакт' }))
    expect(screen.queryByRole('heading', { name: 'Добавить контакт' })).not.toBeInTheDocument()

    await user.click(within(screen.getByRole('navigation', { name: 'Разделы CRM' })).getByRole('button', { name: /Контакты/ }))
    expect(screen.getByRole('heading', { name: 'Анна Тестова' })).toBeInTheDocument()
    expect(screen.getByText('anna@test.ru')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Сделка/ }))
    const dealForm = screen.getByRole('heading', { name: 'Добавить сделку' }).closest('form')!
    expect(within(dealForm).getByLabelText('Контакт')).toHaveValue('1')
    await user.type(within(dealForm).getByLabelText('Название *'), 'Внедрение CRM')
    await user.type(within(dealForm).getByLabelText('Сумма, ₽ *'), '120 000,50')
    await user.selectOptions(within(dealForm).getByLabelText('Этап'), 'negotiation')
    await user.click(within(dealForm).getByRole('button', { name: 'Сохранить сделку' }))

    expect(screen.getByRole('heading', { name: 'Внедрение CRM' })).toBeInTheDocument()
    expect(screen.getAllByText(/120\s?000,5\s?₽/).length).toBeGreaterThan(0)

    await user.click(within(screen.getByRole('navigation', { name: 'Разделы CRM' })).getByRole('button', { name: /Задачи/ }))
    await user.click(screen.getByRole('button', { name: 'Добавить задачу' }))
    const taskForm = screen.getByRole('heading', { name: 'Добавить задачу' }).closest('form')!
    await user.type(within(taskForm).getByLabelText('Задача *'), 'Позвонить Анне')
    await user.selectOptions(within(taskForm).getByLabelText('Контакт'), '1')
    await user.click(within(taskForm).getByRole('button', { name: 'Сохранить задачу' }))

    expect(screen.getByText('Позвонить Анне')).toBeInTheDocument()
    expect(screen.getByText(/Анна Тестова/)).toBeInTheDocument()

    await waitFor(() => {
      const state = stored()
      expect(state.contacts).toHaveLength(1)
      expect(state.deals[0]).toMatchObject({ title: 'Внедрение CRM', amount: 120000.5, contactId: 1, stage: 'negotiation' })
      expect(state.tasks[0]).toMatchObject({ title: 'Позвонить Анне', contactId: 1, done: false })
    })
  })

  it('двигает сделку по этапам и очищает всё после подтверждения', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: 'Загрузить демо' })[0])

    const nav = screen.getByRole('navigation', { name: 'Разделы CRM' })
    await user.click(within(nav).getByRole('button', { name: /Сделки/ }))
    const deal = screen.getByRole('heading', { name: 'Сайт для ритейла' }).closest('article')!
    await user.click(within(deal).getByRole('button', { name: /на следующий этап/ }))
    await waitFor(() => {
      expect(stored().deals.find((item) => item.title === 'Сайт для ритейла')?.stage).toBe('negotiation')
    })

    await user.click(screen.getByRole('button', { name: 'Очистить всё' }))
    await user.click(screen.getByRole('button', { name: 'Да, очистить' }))

    expect(screen.queryByText('Демо-режим')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Данных пока нет · 0 контактов, 0 сделок' })).toBeInTheDocument()
    expect(stored()).toMatchObject({ isDemo: false, contacts: [], deals: [], tasks: [] })
  })
})
