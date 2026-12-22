import { useDocumentTitle } from '../lib/useDocumentTitle'
import { Link, NavLink, Outlet, useNavigate, useNavigation } from 'react-router'
import { logout } from '../auth/session'
import { useAccount, useCart } from '../storeHooks'
import CategoryNav from '../components/CategoryNav'
import { formatPrice } from '../lib/format'

export default function RootLayout() {
  useDocumentTitle()
  const navigation = useNavigation()
  const navigate = useNavigate()
  const me = useAccount()
  const cart = useCart()

  return (
    <>
      <header className="header">
        <Link to="/" className="brand">
          <span aria-hidden="true" className="mark">▥</span> Полка
        </Link>
        {navigation.state === 'loading' && <span className="progress">Загрузка…</span>}
        <nav className="nav" aria-label="Основное меню">
          <NavLink to="/cart">
            Корзина{cart.count > 0 && `: ${cart.count} шт. на ${formatPrice(cart.total)}`}
          </NavLink>
          {me ? (
            <>
              {me.is_manager && <NavLink to="/manager/orders">Рабочее место</NavLink>}
              <NavLink to="/orders" end>
                Мои заказы
              </NavLink>
              <span>{me.username}</span>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  logout()
                  navigate('/')
                }}
              >
                Выйти
              </button>
            </>
          ) : (
            <NavLink to="/login" onMouseEnter={() => void import('../auth/LoginPage')}>Войти</NavLink>
          )}
        </nav>
      </header>
      <div className="layout">
        <aside className="shelf-nav">
          <h2>Категории</h2>
          <CategoryNav />
        </aside>
        <main>
          {cart.error && <p role="alert" className="error">{cart.error.message}</p>}
          <Outlet />
        </main>
      </div>
      <footer className="footer muted">Полка · Книжный магазин · Версия {import.meta.env.VITE_APP_VERSION ?? '2.0'}</footer>
    </>
  )
}
