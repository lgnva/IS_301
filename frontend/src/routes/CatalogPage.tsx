import { useSearchParams } from 'react-router'
import Filters from '../components/Filters'
import ProductList from '../components/ProductList'
import { parseCatalogParams } from '../lib/catalogParams'

export default function CatalogPage() {
  const [params] = useSearchParams()
  const query = parseCatalogParams(params)
  return (
    <>
      <h1>Каталог книг</h1>
      <Filters key={query.category ?? ''} />
      <ProductList query={query} />
    </>
  )
}
