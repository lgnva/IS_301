import { createContext, useContext, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Me } from './api/client'
import { meQuery } from './auth/session'
import { useCartState, type CartState } from './cart/useCart'

const Account = createContext<Me | null>(null)
const Basket = createContext<CartState | null>(null)

export function Store({children}: {children: ReactNode}) {
  const {data} = useQuery(meQuery())
  const cart = useCartState()
  return <Account value={data ?? null}><Basket value={cart}>{children}</Basket></Account>
}

export function useAccount() { return useContext(Account) }
export function useCart() {
  const cart = useContext(Basket)
  if (!cart) throw new Error('Нет контекста корзины')
  return cart
}
