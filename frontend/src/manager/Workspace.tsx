import { NavLink, Outlet } from 'react-router'

export default function Workspace() {
  return <section className="workspace">
    <nav aria-label="Рабочее место" className="worknav">
      <NavLink to="/manager/orders">Заказы</NavLink>
      <NavLink to="/manager/books">Книги</NavLink>
      <NavLink to="/manager/reviews">Модерация</NavLink>
    </nav>
    <Outlet />
  </section>
}
