import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { z } from '../lib/zod'
import { api, toApiError } from '../api/client'
import { applyServerErrors } from '../lib/serverErrors'

const schema = z.object({
  rating: z.number().int().min(1, 'Выберите оценку').max(5),
  text: z.string().trim().min(1, 'Напишите отзыв'),
})
type Values = z.infer<typeof schema>

function Stars({ value, onChange }: { value: number; onChange: (star: number) => void }) {
  return (
    <fieldset className="stars">
      <legend>Оценка</legend>
      {[1, 2, 3, 4, 5].map(star => (
        <label key={star} className={star <= value ? 'chosen' : ''}>
          <input type="radio" name="rating" checked={value === star}
            aria-label={`${star} из 5`} onChange={() => onChange(star)} />
          ★
        </label>
      ))}
    </fieldset>
  )
}

export default function ReviewForm({ slug, onSent }: { slug: string; onSent?: () => void }) {
  const cache = useQueryClient()
  const { control, register, handleSubmit, setError, formState: { errors, isSubmitting, isSubmitSuccessful } } =
    useForm<Values>({ resolver: zodResolver(schema), defaultValues: { rating: 0, text: '' } })

  async function submit(body: Values) {
    try {
      const result = await api.POST('/api/catalog/products/{slug}/reviews/', {
        params: { path: { slug } }, body,
      })
      if (!result.data) throw toApiError(result.response, result.error)
      onSent?.()
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['products', 'detail', slug] }),
        cache.invalidateQueries({ queryKey: ['products', 'list'] }),
      ])
    } catch (error) {
      applyServerErrors(error, setError, ['rating', 'text'])
    }
  }

  if (isSubmitSuccessful) return <p role="status">Спасибо за отзыв!</p>
  return (
    <form className="form narrow" onSubmit={handleSubmit(submit)}>
      <h3>Оставить отзыв</h3>
      {errors.root && <p className="error" role="alert">{errors.root.message}</p>}
      <Controller control={control} name="rating" render={({ field }) =>
        <Stars value={field.value} onChange={field.onChange} />} />
      {errors.rating && <p className="error">{errors.rating.message}</p>}
      <label>Текст отзыва<textarea rows={3} {...register('text')} /></label>
      {errors.text && <p className="error">{errors.text.message}</p>}
      <button disabled={isSubmitting}>Отправить отзыв</button>
    </form>
  )
}
