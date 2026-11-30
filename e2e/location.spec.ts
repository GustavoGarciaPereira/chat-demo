import { expect, test } from '@playwright/test'
import { openApp } from './helpers.js'

test.use({ locale: 'zh-CN' })

test('localiza províncias e cidades chinesas', async ({ page }) => {
  await openApp(page, 'pt-BR')
  await page.getByRole('button', { name: 'Configurações', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Configurações' })).toBeVisible()

  await page.getByRole('button', { name: 'Selecione a província/região' }).click()
  await expect(page.getByRole('option', { name: 'Pequim', exact: true })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Xangai', exact: true })).toBeVisible()
  await page.getByRole('option', { name: 'Pequim', exact: true }).click()

  await page.getByRole('button', { name: 'Selecione a cidade' }).click()
  await expect(page.getByRole('option', { name: 'Beijing', exact: true })).toBeVisible()
  await page.getByRole('option', { name: 'Beijing', exact: true }).click()

  const location = await page.evaluate(() => localStorage.getItem('chat-demo:location'))
  expect(location).toBe('{"region":"CN","province":"110000","city":"110100"}')
  await expect(page.getByRole('button', { name: 'Selecione a província/região' })).toContainText(
    'Pequim'
  )
  await expect(page.getByRole('button', { name: 'Selecione a cidade' })).toContainText('Beijing')
})
