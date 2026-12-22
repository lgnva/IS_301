import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { server } from '../test/server'
import { renderRoute } from '../test/render'
import CatalogPage from './CatalogPage'

test('показывает товары и их количество', async () => {
  renderRoute(<CatalogPage />)
  expect(await screen.findByText('Книга «Канбан»')).toBeInTheDocument()
  expect(screen.getByText('Найдено: 2')).toBeInTheDocument()
  expect(screen.getByText('1 290 ₽')).toBeInTheDocument()
})

test('передаёт фильтры из адреса в запрос к API', async () => {
  let requested = ''
  server.use(
    http.get('*/api/catalog/products/', ({ request }) => {
      requested = new URL(request.url).search
      return HttpResponse.json({ count: 0, next: null, previous: null, results: [] })
    }),
  )
  renderRoute(<CatalogPage />, '/?category=books&ordering=-price&in_stock=true')
  expect(await screen.findByText(/Ничего не найдено/)).toBeInTheDocument()
  expect(new URLSearchParams(requested).get('category')).toBe('books')
  expect(new URLSearchParams(requested).get('ordering')).toBe('-price')
})

test('сортировка меняет адрес и сбрасывает страницу', async () => {
  renderRoute(<CatalogPage />, '/?page=2')
  await screen.findByText('Книга «Канбан»')
  await userEvent.selectOptions(screen.getByLabelText('Сортировка'), '-price')
  expect(screen.getByTestId('location')).toHaveTextContent('/?ordering=-price')
})

test('при ошибке сервера показывает сообщение и кнопку повтора', async () => {
  server.use(
    http.get('*/api/catalog/products/', () =>
      HttpResponse.json({ detail: 'Сервис недоступен' }, { status: 503 }),
    ),
  )
  renderRoute(<CatalogPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Сервис недоступен')
  expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
})

test('показывает ссылку на товар при опечатке', async () => {
  server.use(http.get('*/api/catalog/products/', () => HttpResponse.json({
    count: 0, results: [], previous: null, next: null,
    suggestion: { name: 'Наушники', slug: 'hp-001' },
  })))
  renderRoute(<CatalogPage />, '/?q=наушнеки')
  expect(await screen.findByRole('link', { name: 'Наушники' })).toHaveAttribute('href', '/products/hp-001')
})

test('поиск и диапазон цены за 300 мс вызывают один общий запрос', async () => {
  const calls: URLSearchParams[] = []
  server.use(http.get('*/api/catalog/products/', ({ request }) => {
    calls.push(new URL(request.url).searchParams)
    return HttpResponse.json({ count: 0, results: [], next: null, previous: null })
  }))
  renderRoute(<CatalogPage />, '/?page=2')
  await screen.findByText(/Ничего не найдено/)
  calls.length = 0
  for (const [field, value] of [['Поиск','книга'], ['Цена от','1'], ['Цена от','100'], ['Цена до','900']]) {
    fireEvent.change(screen.getByLabelText(field), { target: { value } })
  }
  expect(calls).toHaveLength(0)
  await waitFor(() => expect(calls).toHaveLength(1))
  expect(Object.fromEntries(calls[0])).toEqual({ q: 'книга', price_min: '100', price_max: '900' })
})
