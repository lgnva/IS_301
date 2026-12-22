import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { renderRoute } from '../test/render'
import { server } from '../test/server'
import ReviewForm from './ReviewForm'

test('звёзды работают с клавиатуры, ответ 400 показывается над формой', async () => {
  const user = userEvent.setup()
  let sent: unknown
  server.use(http.post('*/api/catalog/products/bk-001/reviews/', async ({ request }) => {
    sent = await request.json()
    return HttpResponse.json(['Вы уже оставили отзыв на этот товар.'], { status: 400 })
  }))
  renderRoute(<ReviewForm slug="bk-001" />)
  await user.click(screen.getByLabelText('3 из 5'))
  await user.keyboard('{ArrowRight}')
  await user.type(screen.getByLabelText('Текст отзыва'), 'Интересно')
  await user.click(screen.getByText('Отправить отзыв'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Вы уже оставили отзыв')
  expect(sent).toEqual({ rating: 4, text: 'Интересно' })
})
