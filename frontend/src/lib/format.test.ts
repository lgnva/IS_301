import { expect, test } from 'vitest'
import { formatPrice } from './format'

test('сохраняет копейки, не добавляя нули целым ценам', () => {
  expect(formatPrice('790.25')).toContain('790,25')
  expect(formatPrice('790.00')).not.toContain(',')
})
