import { randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { loginAs } from './helpers.ts'

const buyer = 'lab9_' + randomBytes(6).toString('hex')
const password = randomBytes(20).toString('hex')
let number: string
test.describe.configure({ mode: 'serial', timeout: 60000 })

test('регистрация, перенос корзины и покупка', async ({ page }) => {
  await page.goto('/register')
  await page.getByLabel('Имя пользователя').fill(buyer)
  await page.getByLabel('Электронная почта').fill(buyer + '@example.com')
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByLabel('Пароль ещё раз').fill(password)
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click()
  await page.getByRole('button', { name: 'Выйти' }).click()
  await page.goto('/?category=books&in_stock=true')
  const card = page.locator('.card').first()
  const name = await card.locator('h2').innerText()
  await card.getByRole('button', { name: 'В корзину' }).click()
  await page.getByRole('link', { name: /Корзина: 1 шт/ }).click()
  await page.getByRole('link', { name: 'Оформить заказ' }).click()
  await expect(page).toHaveURL(/login\?next=%2Fcheckout/)
  await page.getByLabel('Имя пользователя').fill(buyer)
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page).toHaveURL('/checkout')
  await page.getByLabel('Получатель').fill('Тестовый покупатель')
  await page.getByLabel('Телефон').fill('+7 913 123-45-67')
  await page.getByRole('button', { name: 'Подтвердить заказ' }).click()
  await expect(page.getByText('Заказ оформлен. Спасибо!')).toBeVisible()
  await expect(page.getByRole('cell', { name })).toBeVisible()
  number = '№' + new URL(page.url()).pathname.split('/').filter(Boolean).at(-1)
})

test('менеджер подтверждает только созданный тестом заказ', async ({ page }) => {
  const secret = process.env.E2E_MANAGER_PASSWORD
  if (!secret) throw new Error('Задайте E2E_MANAGER_PASSWORD')
  await loginAs(page, process.env.E2E_MANAGER_LOGIN ?? 'manager', secret, '/manager/orders?status=new')
  const row = page.getByRole('row').filter({ has: page.getByText(number, { exact: true }) })
  const cancel = row.getByRole('button', { name: 'Отменить' })
  await cancel.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Применить' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(cancel).toBeFocused()
  await row.getByRole('button', { name: 'Подтвердить' }).click()
  await dialog.getByRole('button', { name: 'Применить' }).click()
  await expect(row).toHaveCount(0)
  await page.getByRole('combobox', { name: /Статус/ }).selectOption('confirmed')
  await expect(row).toContainText('Подтверждён')
})

test('раздел менеджера закрыт для покупателей', async ({ page }) => {
  await loginAs(page, buyer, password)
  await page.goto('/manager/orders')
  await expect(page.getByRole('heading', { name: 'Нет доступа' })).toBeVisible()
})
