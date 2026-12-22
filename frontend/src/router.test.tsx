import { Store } from './Store'
import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, test } from 'vitest'
import { queryClient } from './queryClient'
import { routes } from './router'
import { server } from './test/server'

test('загрузчик показывает 404 для неизвестного товара', async () => {
  server.use(http.get('*/api/catalog/products/nope/', () =>
    HttpResponse.json({ detail: 'Нет товара' }, { status: 404 })))
  const router = createMemoryRouter(routes, { initialEntries: ['/products/nope'] })
  render(<QueryClientProvider client={queryClient}><Store><RouterProvider router={router} /></Store></QueryClientProvider>)
  expect(await screen.findByRole('heading', { name: 'Не найдено' })).toBeVisible()
  router.dispose()
  queryClient.clear()
})
