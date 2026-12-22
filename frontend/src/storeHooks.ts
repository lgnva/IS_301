import { createContext, useContext } from 'react'
import type { Me } from './api/client'
import type { CartState } from './cart/useCart'

export const Account = createContext<Me | null>(null)
export const Basket = createContext<CartState | null>(null)

export function useAccount() { return useContext(Account) }
export function useCart() {
  const cart = useContext(Basket)
  if (!cart) throw new Error('Нет контекста корзины')
  return cart
}
