import { Link, Outlet, useNavigation } from 'react-router'
import CategoryNav from '../components/CategoryNav'

export default function RootLayout() {
  const navigation = useNavigation()

  return (
    <>
      <header className="header">
        <Link to="/" className="brand">
          <span aria-hidden="true" className="mark">▥</span> Полка
        </Link>
        <span className="tagline">Техника и книги</span>
        {navigation.state === 'loading' && <span className="progress">Загрузка…</span>}
      </header>
      <div className="layout">
        <aside>
          <h2>Категории</h2>
          <CategoryNav />
        </aside>
        <main>
          <Outlet />
        </main>
      </div>
    </>
  )
}
