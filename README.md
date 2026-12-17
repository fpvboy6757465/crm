# CRM

![CI](https://github.com/fpvboy6757465/crm/actions/workflows/ci.yml/badge.svg)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0b1020)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline--first-0b0f14)
![License](https://img.shields.io/badge/license-MIT-green)

**CRM** — мини-система для отдела продаж: контакты, сделки по этапам воронки,
задачи и дашборд с метриками. Офлайн-first: данные лежат в `localStorage`, бэкенда
и регистрации нет. React 19 + TypeScript + Vite, ставится как PWA.

![Дашборд CRM](docs/screenshots/dashboard.png)

## Что умеет

- **Контакты**: имя, компания, телефон, email, заметка; поиск по всем полям.
- **Сделки**: стадии `Новая → Переговоры → Предложение → Успех / Провал`,
  переключение этапа прямо в карточке, сумма и привязка к контакту.
- **Задачи**: заголовок, срок, приоритет, привязка к сделке, отметка «выполнено».
- **Дашборд**: количество контактов/сделок, сумма в работы, конверсия в успех,
  распределение сделок по этапам и ближайшие задачи.
- **Пустой старт**: приложение начинается с нуля; демо-набор (6 контактов,
  6 сделок, задачи) подгружается кнопкой и очищается с подтверждением.
- **Надёжное хранилище**: версия схемы `crm.state.v1`, валидация при загрузке,
  повреждённые данные не роняют интерфейс.
- **Доступность**: семантика форм, `aria`-атрибуты, видимый фокус,
  `prefers-reduced-motion`, адаптив от 360px.

## Стек

- React 19, TypeScript 6 (strict), Vite 8
- Vitest + Testing Library, Playwright (E2E)
- ESLint 10, GitHub Actions (lint → types → unit → e2e → GitHub Pages)

## Запуск

```bash
npm ci
npm run dev        # http://localhost:5173
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

## Структура

```
src/
  domain/       # типы, чистая логика CRM, метрики, демо-данные, тесты
  data/         # репозиторий localStorage, тесты
  ui/           # иконки
  App.tsx       # интерфейс: обзор, контакты, сделки, задачи, формы
  styles.css    # тёмная космическая тема, белые кнопки, адаптив
e2e/            # Playwright-сценарии
```

Демо: https://fpvboy6757465.github.io/crm/
