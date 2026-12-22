import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type {ReactNode} from 'react'
import { expect, test } from 'vitest'
import { Store } from './Store'
import { useCart, useAccount } from './storeHooks'
import { makeProduct } from './test/fixtures'
import { guestCart } from './cart/guestCart'

test('гостевая корзина ограничивает добавление одного издания', () => {
  const cache = new QueryClient()
  const wrapper = ({children}: {children: ReactNode}) =>
    <QueryClientProvider client={cache}><Store>{children}</Store></QueryClientProvider>
  const {result, unmount} = renderHook(() => ({cart:useCart(), account:useAccount()}), {wrapper})
  expect(result.current.account).toBeNull()
  act(() => {
    for(let i=0;i<5;i++) result.current.cart.add(makeProduct())
  })
  expect(result.current.cart.count).toBe(3)
  expect(result.current.cart.total).toBe('3870.00')
  unmount()
  guestCart.clear()
  cache.clear()
})
