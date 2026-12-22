import { useEffect } from 'react'
import { useLocation } from 'react-router'

const labels: Record<string, string> = {
  '': 'Каталог', products: 'Книга', login: 'Вход', register: 'Регистрация',
  checkout: 'Оформление', cart: 'Корзина', orders: 'Мои заказы', manager: 'Рабочее место',
}

export function useDocumentTitle() {
  const {pathname} = useLocation()
  useEffect(() => {
    const title = () => {
      const text = document.querySelector('main h1, [role=alert] h1')?.textContent
      document.title = (text || labels[pathname.split('/')[1]] || 'Страница не найдена') + ' · Полка'
    }
    title()
    const observer = new MutationObserver(title)
    observer.observe(document.body, {subtree:true, childList:true, characterData:true})
    return () => observer.disconnect()
  }, [pathname])
}
