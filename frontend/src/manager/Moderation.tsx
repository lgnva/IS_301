import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toApiError } from '../api/client'

export default function Moderation() {
  const cache = useQueryClient()
  const queue = useQuery({
    queryKey: ['staff', 'pending'],
    queryFn: async () => {
      const r = await api.GET('/api/staff/reviews/')
      if (!r.data) throw toApiError(r.response, r.error)
      return r.data
    },
  })
  const decision = useMutation({
    mutationFn: async ({id, approve}: {id: number; approve: boolean}) => {
      const r = await api.PUT('/api/staff/reviews/{id}/', {
        params: {path: {id}}, body: {approve},
      })
      if (!r.data) throw toApiError(r.response, r.error)
    },
    onSuccess: async () => {
      await Promise.all([queue.refetch(), cache.invalidateQueries({queryKey: ['products']})])
    },
  })
  return <>
    <h1>Отзывы на проверке</h1>
    {queue.isPending && <p>Загрузка…</p>}
    {queue.isError && <button onClick={() => void queue.refetch()}>Повторить загрузку</button>}
    {decision.isError && <p role="alert">Решение не сохранено. Обновите список.</p>}
    {queue.data?.count === 0 && <p>Все отзывы проверены.</p>}
    {queue.data?.results.map(review => <article key={review.id} className="details">
      <h2>{review.book}</h2>
      <b>{review.author}</b> · <span className="stars">{'★'.repeat(review.rating)}</span>
      <p>{review.text}</p>
      <button disabled={decision.isPending} onClick={() => decision.mutate({id: review.id, approve: true})}>Одобрить</button>{' '}
      <button className="secondary" disabled={decision.isPending} onClick={() => decision.mutate({id: review.id, approve: false})}>Отклонить</button>
    </article>)}
  </>
}
