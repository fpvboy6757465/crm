import { expect, test } from '@playwright/test'

test.describe('CRM', () => {
  test('стартует с нуля, загружает демо и переживает перезагрузку', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/CRM/)
    await expect(page.getByRole('heading', { name: 'Данных пока нет · 0 контактов, 0 сделок' })).toBeVisible()
    await expect(page.getByText('Демо-режим')).toBeHidden()

    await page.getByRole('button', { name: 'Загрузить демо' }).first().click()
    await expect(page.getByText('Демо-режим')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Сделки по этапам' })).toBeVisible()
    await expect(page.getByText('CRM для отдела продаж')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Разделы CRM' }).getByRole('button', { name: /Контакты/ })).toContainText('6')

    await page.reload()
    await expect(page.getByText('Демо-режим')).toBeVisible()
    await expect(page.getByText('CRM для отдела продаж')).toBeVisible()
    const raw = await page.evaluate(() => localStorage.getItem('crm.state.v1'))
    expect(raw).toContain('Анна Смирнова')
  })

  test('ведёт контакт, сделку и задачу через формы', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('button', { name: 'Добавить контакт' }).first().click()
    const contactForm = page.locator('form', { has: page.getByRole('heading', { name: 'Добавить контакт' }) })
    await contactForm.getByLabel('Имя *').fill('   ')
    await contactForm.getByRole('button', { name: 'Сохранить контакт' }).click()
    await expect(contactForm.getByRole('alert')).toHaveText('Укажите имя контакта')
    await contactForm.getByLabel('Имя *').fill('Иван Тестов')
    await contactForm.getByLabel('Компания').fill('Тест-Софт')
    await contactForm.getByLabel('Email').fill('ivan@test.ru')
    await contactForm.getByRole('button', { name: 'Сохранить контакт' }).click()
    await expect(contactForm).toBeHidden()

    const nav = page.getByRole('navigation', { name: 'Разделы CRM' })
    await nav.getByRole('button', { name: /Контакты/ }).click()
    await expect(nav.getByRole('button', { name: /Контакты/ })).toContainText('1')
    await expect(page.getByRole('heading', { name: 'Иван Тестов' })).toBeVisible()

    const search = page.getByLabel('Поиск контактов')
    await search.fill('нет такого')
    await expect(page.getByText('Ничего не найдено')).toBeVisible()
    await search.fill('тест-софт')
    await expect(page.getByRole('heading', { name: 'Иван Тестов' })).toBeVisible()

    await page.getByRole('button', { name: 'Сделка', exact: true }).click()
    const dealForm = page.locator('form', { has: page.getByRole('heading', { name: 'Добавить сделку' }) })
    await expect(dealForm.getByLabel('Контакт')).toHaveValue('1')
    await dealForm.getByLabel('Название *').fill('Пилот CRM')
    await dealForm.getByLabel('Сумма, ₽ *').fill('250 000,50')
    await dealForm.getByLabel('Этап').selectOption('negotiation')
    await dealForm.getByLabel('Комментарий').fill('Согласовали смету')
    await dealForm.getByRole('button', { name: 'Сохранить сделку' }).click()
    await expect(dealForm).toBeHidden()

    const dealCard = page.locator('article', { has: page.getByRole('heading', { name: 'Пилот CRM' }) })
    await expect(dealCard).toContainText('250\u00A0000,5\u00A0₽')
    await expect(dealCard).toContainText('Иван Тестов')
    await dealCard.getByRole('button', { name: /на следующий этап/ }).click()
    await expect(dealCard.getByLabel(/Этап сделки/)).toHaveValue('proposal')

    await nav.getByRole('button', { name: /Задачи/ }).click()
    await page.getByRole('button', { name: 'Добавить задачу' }).click()
    const taskForm = page.locator('form', { has: page.getByRole('heading', { name: 'Добавить задачу' }) })
    await taskForm.getByLabel('Задача *').fill('Отправить договор')
    await taskForm.getByLabel('Контакт').selectOption('1')
    await taskForm.getByRole('button', { name: 'Сохранить задачу' }).click()
    await expect(taskForm).toBeHidden()
    await expect(page.getByText('Отправить договор', { exact: true })).toBeVisible()

    await page.getByRole('checkbox', { name: 'Выполнено: Отправить договор' }).check()
    await page.getByRole('button', { name: 'Выполненные', exact: true }).click()
    await expect(page.getByText('Отправить договор', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Открытые', exact: true }).click()
    await expect(page.getByText('Отправить договор', { exact: true })).toBeHidden()

    await page.reload()
    await expect(nav.getByRole('button', { name: /Задачи/ })).toHaveText('Задачи')
    await nav.getByRole('button', { name: /Сделки/ }).click()
    await expect(page.locator('article', { has: page.getByRole('heading', { name: 'Пилот CRM' }) }).getByLabel(/Этап сделки/)).toHaveValue('proposal')
  })

  test('очищает демо-данные после подтверждения', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Загрузить демо' }).first().click()
    await expect(page.getByText('Демо-режим')).toBeVisible()

    await page.getByRole('button', { name: 'Начать с нуля' }).click()
    await expect(page.getByText('Демо-режим')).toBeVisible()
    await page.getByRole('button', { name: 'Да, очистить' }).click()

    await expect(page.getByText('Демо-режим')).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Данных пока нет · 0 контактов, 0 сделок' })).toBeVisible()
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('crm.state.v1') ?? '{}'))
    expect(state).toMatchObject({ isDemo: false, contacts: [], deals: [], tasks: [] })
  })

  test('не ломается от повреждённых данных в localStorage', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('crm.state.v1', '{broken'))
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Данных пока нет · 0 контактов, 0 сделок' })).toBeVisible()
  })

  test('мобильная раскладка без горизонтального скролла страницы', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Загрузить демо' }).first().click()
    await expect(page.getByRole('heading', { name: 'Сделки по этапам' })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.getByRole('navigation', { name: 'Разделы CRM' }).getByRole('button', { name: /Сделки/ }).click()
    await expect(page.getByRole('heading', { name: 'CRM для отдела продаж' })).toBeVisible()
  })
})
