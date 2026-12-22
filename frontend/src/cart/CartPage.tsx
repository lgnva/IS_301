import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { formatPrice } from '../lib/format'
import { useCart } from '../storeHooks'

export default function CartPage() {
  const cart = useCart()
  const changes = useQueryClient().getQueryData<{ name: string; old: string; price: string }[]>(['cart', 'priceChanges'])

  if (cart.items.length === 0) {
    return (
      <section className="details narrow">
        <h1>Корзина</h1>
        <p className="muted">
          Корзина пуста. <Link to="/">В каталог</Link>
        </p>
      </section>
    )
  }

  return (
    <section className="details narrow">
      <h1>Корзина</h1>
      <p className="muted">До трёх экземпляров каждого издания в одном заказе.</p>
      {changes?.map(({ name, old, price }) => (
        <p key={name} role="status">{name}. Цена изменилась: было {formatPrice(old)}, стало {formatPrice(price)}.</p>
      ))}
      <table className="table">
        <tbody>
          {cart.items.map((item) => (
            <tr key={item.product_id}>
              <td>
                <Link to={`/products/${item.slug}`}>{item.name}</Link>
              </td>
              <td className="qty">
                <button
                  type="button"
                  aria-label={`Убрать одну штуку: ${item.name}`}
                  onClick={() => cart.setQuantity(item.product_id, item.quantity - 1)}
                >
                  −
                </button>
                <span>{item.quantity}</span>
                <button
                  type="button"
                  aria-label={`Добавить одну штуку: ${item.name}`}
                  disabled={item.quantity >= Math.min(3, item.stock)}
                  onClick={() => cart.setQuantity(item.product_id, item.quantity + 1)}
                >
                  +
                </button>
              </td>
              <td>{formatPrice(item.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {cart.error && (
        <p className="error" role="alert">
          {cart.error.message}
        </p>
      )}
      <p className="price">Итого: {formatPrice(cart.total)}</p>
      {cart.isGuest && (
        <p className="muted">
          Цены предварительные: после входа корзина перейдёт на сервер, и он пересчитает сумму.
        </p>
      )}
      <Link className="button" to="/checkout" onMouseEnter={() => void import('../orders/CheckoutPage')}>
        Оформить заказ
      </Link>
    </section>
  )
}
