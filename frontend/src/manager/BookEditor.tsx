import { useEffect, useState } from 'react'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { api, ApiError, toApiError } from '../api/client'
import { categoriesQuery } from '../api/queries'
import type { components } from '../api/schema'

type Book = components['schemas']['Book']
type Draft = components['schemas']['BookRequest']

function useCover() {
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState('')
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  function choose(next?: File) {
    setFile(next)
    setPreview(next ? URL.createObjectURL(next) : '')
  }
  return { file, preview, choose }
}

function Form({ book }: { book?: Book }) {
  const {data: categories} = useSuspenseQuery(categoriesQuery())
  const cache = useQueryClient()
  const navigate = useNavigate()
  const {file, preview, choose} = useCover()
  const cover = preview || book?.image
  const [draft, setDraft] = useState<Draft>({
    name: book?.name ?? '', sku: book?.sku ?? '', slug: book?.slug ?? '',
    binding: book?.binding ?? 'hard', category: book?.category ?? categories[0].id,
    description: book?.description ?? '', price: book?.price ?? '', stock: book?.stock ?? 1,
  })
  const save = useMutation({
    mutationFn: async () => {
      if (file && (file.size > 5242880 || !['image/png','image/jpeg','image/webp'].includes(file.type)))
        throw new ApiError(400, 'Выберите PNG, JPEG или WebP до 5 МБ.')
      const bodySerializer = () => {
        const payload = new FormData()
        for (const [key, value] of Object.entries(draft)) payload.set(key, String(value))
        if (file) payload.set('image', file)
        return payload
      }
      const options = { body: draft, bodySerializer }
      const r = book
        ? await api.PATCH('/api/staff/books/{id}/', { ...options, params: {path: {id: book.id}} })
        : await api.POST('/api/staff/books/', options)
      if (!r.data) throw toApiError(r.response, r.error)
      return r.data
    },
    onSuccess: async saved => {
      await Promise.all(['products','staff'].map(key => cache.invalidateQueries({queryKey: [key]})))
      await navigate('/products/' + saved.slug)
    },
  })
  const errors = save.error instanceof ApiError ? save.error.fields : {}
  const hint = (name: string) => errors[name] && <small className="error">{errors[name].join(' ')}</small>
  return <form className="form details editor" onSubmit={e => {
    e.preventDefault()
    if (!save.isPending) save.mutate()
  }}>
    <h1>{book ? 'Редактировать книгу' : 'Добавить книгу'}</h1>
    <div className="fields">
      <label>Название<input required maxLength={200} value={draft.name} onChange={e => setDraft({...draft,name:e.target.value})}/>{hint('name')}</label>
      <label>Артикул<input required maxLength={32} value={draft.sku} onChange={e => setDraft({...draft,sku:e.target.value})}/>{hint('sku')}</label>
      <label>Адрес книги<input required pattern="[a-zA-Z0-9_\-]+" maxLength={200} placeholder="anne-01" value={draft.slug} onChange={e => setDraft({...draft,slug:e.target.value})}/>{hint('slug')}</label>
      <label>Раздел<select value={draft.category} onChange={e => setDraft({...draft,category:Number(e.target.value)})}>
        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>{hint('category')}</label>
      <label>Переплёт<select value={draft.binding} onChange={e => setDraft({...draft,binding:e.target.value === 'hard' ? 'hard' : 'soft'})}>
        <option value="hard">Твёрдый</option><option value="soft">Мягкий</option>
      </select>{hint('binding')}</label>
      <label>Цена, ₽<input type="number" min="1" max="99999999.99" step="0.01" required value={draft.price} onChange={e => setDraft({...draft,price:e.target.value})}/>{hint('price')}</label>
      <label>Остаток<input type="number" min="0" max="1000000" required value={draft.stock} onChange={e => setDraft({...draft,stock:Number(e.target.value)})}/>{hint('stock')}</label>
      <label>Обложка до 5 МБ<input type="file" required={!book} accept="image/jpeg,image/png,image/webp" onChange={e => choose(e.target.files?.[0])}/>{hint('image')}</label>
    </div>
    {cover && <img width="180" src={cover} alt="Предпросмотр обложки"/>}
    <label>Описание<textarea rows={3} value={draft.description} onChange={e => setDraft({...draft,description:e.target.value})}/>{hint('description')}</label>
    {save.error && <p role="alert">{save.error.message}</p>}
    <button disabled={save.isPending}>Сохранить книгу</button>
  </form>
}

function Edit({ id }: { id: number }) {
  const {data} = useSuspenseQuery({
    queryKey: ['staff','book',id],
    queryFn: async () => {
      const r = await api.GET('/api/staff/books/{id}/', {params: {path: {id}}})
      if (!r.data) throw toApiError(r.response, r.error)
      return r.data
    },
  })
  return <Form key={id} book={data}/>
}

export default function BookEditor() {
  const {id} = useParams()
  return id ? <Edit id={Number(id)}/> : <Form/>
}
