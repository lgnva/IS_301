import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import type { Category } from '../api/client'
import { categoriesQuery } from '../api/queries'

export default function Breadcrumbs({ category }: { category: Category }) {
  const { data = [] } = useQuery(categoriesQuery())
  const bySlug = new Map(data.map(item => [item.slug, item]))
  const path: Category[] = []
  const seen = new Set<string>()
  let current: Category | undefined = category
  while (current && !seen.has(current.slug)) {
    seen.add(current.slug)
    path.unshift(current)
    current = current.parent ? bySlug.get(current.parent) : undefined
  }

  return (
    <nav aria-label="Путь к товару" className="breadcrumbs">
      <Link to="/">Каталог</Link>
      {path.map(item => (
        <Link key={item.id} to={`/?category=${encodeURIComponent(item.slug)}`}>{item.name}</Link>
      ))}
    </nav>
  )
}
