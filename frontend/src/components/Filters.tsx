import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { orderingOptions } from '../lib/catalogParams'

const SEARCH_DELAY = 300

function readFields(params: URLSearchParams) {
  return {
    q: params.get('q') ?? '',
    price_min: params.get('price_min') ?? '',
    price_max: params.get('price_max') ?? '',
  }
}

export default function Filters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const timer = useRef<number | undefined>(undefined)
  const [editState, setEditState] = useState(() => ({
    params: searchParams,
    fields: readFields(searchParams),
  }))
  const draft = editState.params === searchParams ? editState.fields : readFields(searchParams)

  useEffect(() => () => window.clearTimeout(timer.current), [searchParams])

  function commit(fields: typeof draft, option?: [string, string]) {
    window.clearTimeout(timer.current)
    const next = new URLSearchParams(searchParams)
    const entries = Object.entries(fields)
    if (option) entries.push(option)
    for (const [name, raw] of entries) {
      const value = raw.trim()
      if (value) next.set(name, value)
      else next.delete(name)
    }
    next.delete('page')
    setSearchParams(next, { replace: !option })
  }

  function edit(name: keyof typeof draft, value: string) {
    const next = { ...draft, [name]: value }
    setEditState({ params: searchParams, fields: next })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => commit(next), SEARCH_DELAY)
  }

  function update(name: string, value: string) {
    commit(draft, [name, value])
  }

  return (
    <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
      <label>
        Поиск
        <input type="search" placeholder="Название или описание" value={draft.q} onChange={(e) => edit('q', e.target.value)} />
      </label>
      <label>
        Цена от
        <input
          type="number"
          min={0}
          value={draft.price_min}
          onChange={(e) => edit('price_min', e.target.value)}
        />
      </label>
      <label>
        Цена до
        <input
          type="number"
          min={0}
          value={draft.price_max}
          onChange={(e) => edit('price_max', e.target.value)}
        />
      </label>
      <label>Переплёт
        <select value={searchParams.get('binding') ?? ''} onChange={e => update('binding', e.target.value)}>
          <option value="">Любой</option><option value="hard">Твёрдый</option><option value="soft">Мягкий</option>
        </select>
      </label>
      <label className="inline">
        <input
          type="checkbox"
          checked={searchParams.get('in_stock') === 'true'}
          onChange={(e) => update('in_stock', e.target.checked ? 'true' : '')}
        />
        В наличии
      </label>
      <label className="inline">
        <input
          type="checkbox"
          checked={searchParams.get('on_sale') === 'true'}
          onChange={(e) => update('on_sale', e.target.checked ? 'true' : '')}
        />
        Со скидкой
      </label>
      <label>
        Сортировка
        <select
          value={searchParams.get('ordering') ?? ''}
          onChange={(e) => update('ordering', e.target.value)}
        >
          {orderingOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </form>
  )
}
