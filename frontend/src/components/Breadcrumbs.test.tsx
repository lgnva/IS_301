import { screen, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import { categories } from '../test/fixtures'
import { renderRoute } from '../test/render'
import Breadcrumbs from './Breadcrumbs'

test('строит путь от корня до категории товара', async () => {
  renderRoute(<Breadcrumbs category={categories[1]} />)
  await waitFor(() => expect(screen.getAllByRole('link').map(a => a.textContent))
    .toEqual(['Каталог', 'Книги', 'Программирование']))
  expect(screen.getByText('Книги')).toHaveAttribute('href', '/?category=books')
})
