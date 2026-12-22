import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { api, toApiError } from '../api/client'
import Pagination from '../components/Pagination'
import { formatPrice } from '../lib/format'

export default function Books() {
  const [params] = useSearchParams()
  const page = Number(params.get('page')) || 1
  const books = useQuery({
    queryKey: ['staff', 'books', page],
    queryFn: async () => {
      const r = await api.GET('/api/staff/books/', { params: { query: { page } } })
      if (!r.data) throw toApiError(r.response, r.error)
      return r.data
    },
  })
  if (books.isPending) return <p>Загружаем книги…</p>
  if (books.isError) return <p role="alert">Не удалось загрузить книги. <button onClick={() => void books.refetch()}>Повторить</button></p>
  return <>
    <h1>Книги в продаже</h1>
    <Link className="button" to="new">Добавить книгу</Link>
    <ul className="stocklist">{books.data.results.map(book =>
      <li key={book.id}>
        <img src={book.image ?? '/no-image.svg'} alt="" />
        <div><b>{book.name}</b><br/>{book.sku} · {book.stock} шт. · {formatPrice(book.price)}</div>
        <Link to={String(book.id)}>Изменить</Link>
      </li>)}</ul>
    <Pagination count={books.data.count} />
  </>
}
