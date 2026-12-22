import type { RouteObject } from 'react-router'
import { orderQuery } from './api/orders'
import { categoriesQuery, productQuery, productsQuery } from './api/queries'
import { meQuery, requireManager, requireUser } from './auth/session'
import CartPage from './cart/CartPage'
import { parseCatalogParams } from './lib/catalogParams'
import { queryClient } from './queryClient'
import CatalogPage from './routes/CatalogPage'
import NotFoundPage from './routes/NotFoundPage'
import ProductPage from './routes/ProductPage'
import RootLayout from './routes/RootLayout'
import RouteError from './routes/RouteError'

export const routes = [
  {
    path: '/',
    Component: RootLayout,
    ErrorBoundary: RouteError,
    HydrateFallback: () => <p className="muted">Загрузка…</p>,
    loader: async () => {
      void queryClient.prefetchQuery(categoriesQuery())
      await queryClient.ensureQueryData(meQuery())
      return null
    },
    children: [
      {
        index: true,
        Component: CatalogPage,
        loader: ({ request }) => {
          const query = parseCatalogParams(new URL(request.url).searchParams)
          void queryClient.prefetchQuery(productsQuery(query))
          return null
        },
      },
      {
        path: 'products/:slug',
        Component: ProductPage,
        ErrorBoundary: RouteError,
        loader: async ({ params }) => {
          await queryClient.ensureQueryData(productQuery(params.slug!))
          return null
        },
      },
      { path: 'cart', Component: CartPage },
      { path: 'login', lazy: async () => ({ Component: (await import('./auth/LoginPage')).default }) },
      { path: 'register', lazy: async () => ({ Component: (await import('./auth/RegisterPage')).default }) },
      {
        path: 'checkout',
        lazy: async () => ({ Component: (await import('./orders/CheckoutPage')).default }),
        loader: async ({ request }) => {
          await requireUser(request)
          return null
        },
      },
      {
        path: 'orders',
        lazy: async () => ({ Component: (await import('./orders/OrdersPage')).default }),
        loader: async ({ request }) => {
          await requireUser(request)
          return null
        },
      },
      {
        path: 'orders/:orderId',
        lazy: async () => ({ Component: (await import('./orders/OrderPage')).default }),
        ErrorBoundary: RouteError,
        loader: async ({ request, params }) => {
          await requireUser(request)
          await queryClient.ensureQueryData(orderQuery(Number(params.orderId)))
          return null
        },
      },
      {
        path: 'manager',
        lazy: async () => ({ Component: (await import('./manager/Workspace')).default }),
        ErrorBoundary: RouteError,
        loader: async ({ request }) => {
          await requireManager(request)
          return null
        },
        children: [
          { path: 'reviews', lazy: async () => ({ Component: (await import('./manager/Moderation')).default }) },
          { path: 'books/new', lazy: async () => ({ Component: (await import('./manager/BookEditor')).default }) },
          { path: 'books/:id', lazy: async () => ({ Component: (await import('./manager/BookEditor')).default }) },
          { path: 'books', lazy: async () => ({ Component: (await import('./manager/Books')).default }) },
          {
            path: 'orders',
            // раздел менеджера загружается отдельным файлом, только когда он нужен
            lazy: async () => ({ Component: (await import('./manager/ManagerOrdersPage')).default }),
          },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
] satisfies RouteObject[]
