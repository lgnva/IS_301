import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { productsQuery } from '../api/queries'
import type { ProductQuery } from '../lib/catalogParams'
import Pagination from './Pagination'
import ProductCard from './ProductCard'
import ProductGridSkeleton from './ProductGridSkeleton'
export default function ProductList({ query }: { query: ProductQuery }) {
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery(productsQuery(query))
  if (isPending) return <ProductGridSkeleton />
  if (isError) return (
    <div className="load-error" role="alert">
      <p>Не удалось загрузить каталог. {error instanceof TypeError ? 'Проверьте соединение.' : error.message}</p>
      <button type="button" onClick={() => void refetch()}>Повторить</button>
    </div>
  )
  if (!data.results.length) return (
    <p className="muted">Ничего не найдено. {data.suggestion
      ? <>Возможно, вы искали <Link to={`/products/${data.suggestion.slug}`}>{data.suggestion.name}</Link>?</>
      : 'Измените условия поиска.'}</p>
  )
  return (<>
      <p className="muted">Найдено: {data.count}</p>
      <div className={isPlaceholderData ? 'grid stale' : 'grid'}>
        {data.results.map(product => <ProductCard key={product.id} product={product} />)}
      </div>
      <Pagination count={data.count} pageSize={12} />
    </>
  )
}
