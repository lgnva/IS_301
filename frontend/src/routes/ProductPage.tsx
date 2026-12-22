import AddToCartButton from '../components/AddToCartButton'
import { meQuery } from '../auth/session'
import { lazy, Suspense, useState } from 'react'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { productQuery } from '../api/queries'
import Breadcrumbs from '../components/Breadcrumbs'
import Reviews from '../components/Reviews'
import { formatPrice } from '../lib/format'

const ReviewForm = lazy(() => import('../components/ReviewForm'))

export default function ProductPage() {
  const [submitted, setSubmitted] = useState('')
  const { data: me } = useQuery(meQuery())
  const { slug } = useParams() as { slug: string }
  const { data: product } = useSuspenseQuery(productQuery(slug))

  return (
    <article className="details">
      <Breadcrumbs category={product.category} />
      <h1>{product.name}</h1>
      <img className="product-image" src={product.image ?? '/no-image.svg'} alt={product.name} />
      <p className="muted">Артикул {product.sku} · {product.binding === 'soft' ? 'Мягкий' : 'Твёрдый'} переплёт</p>
      <p className="price">
        {formatPrice(product.price)}
        {product.old_price && <s className="old-price">{formatPrice(product.old_price)}</s>}
      </p>
      <p className={product.in_stock ? 'muted' : 'error'}>
        {product.in_stock ? `В наличии: ${product.stock} шт.` : 'Нет в наличии'}
      </p>
      <AddToCartButton product={product} />
      <p>{product.description}</p>
      <h2>Отзывы ({product.reviews_count})</h2>
      <Reviews slug={slug} />
      <p className="muted">Один отзыв после получения книги. Отзывы публикуются после проверки.</p>
      {me && submitted === slug && <p role="status" className="success">Спасибо! Отзыв отправлен на проверку.</p>}
      {me && product.can_review && submitted !== slug && (
        <Suspense fallback={null}>
          <ReviewForm key={slug} slug={slug} onSent={() => setSubmitted(slug)} />
        </Suspense>
      )}
    </article>
  )
}
