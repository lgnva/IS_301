import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { meQuery } from './auth/session'
import { useCartState } from './cart/useCart'
import { Account, Basket } from './storeHooks'

export function Store({children}: {children: ReactNode}) {
  const {data} = useQuery(meQuery())
  const cart = useCartState()
  return <Account value={data ?? null}><Basket value={cart}>{children}</Basket></Account>
}
