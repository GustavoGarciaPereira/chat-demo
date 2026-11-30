import { devices, expect, test } from '@playwright/test'
import { mockChatApi, openApp } from './helpers.js'

test.use({ ...devices['Pixel 7'] })

test('toque revela ações e tocar fora fecha', async ({ page }) => {
  await openApp(page)
  await mockChatApi(page, { text: 'Resposta touch.' })
  const composer = page.getByPlaceholder('Digite uma mensagem')

  await composer.fill('Teste touch')
  await composer.press('Enter')
  await expect(page.getByText('Resposta touch.')).toBeVisible()

  const actions = page
    .locator('[class*="actions-"]')
    .filter({ has: page.getByRole('button', { name: 'Uso de tokens' }) })
    .first()
  await expect(actions).toHaveCSS('opacity', '0')

  await page.getByText('Resposta touch.').tap()
  await expect(actions).toHaveCSS('opacity', '1')
  await expect(actions).toHaveCSS('pointer-events', 'auto')

  await page.getByText('Teste touch').tap()
  await expect(actions).toHaveCSS('opacity', '0')

  await page.getByRole('button', { name: 'Uso de tokens' }).focus()
  await expect(actions).toHaveCSS('opacity', '1')
})
