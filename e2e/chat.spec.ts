import { expect, test } from '@playwright/test'
import { mockChatApi, openApp } from './helpers.js'

test('envia mensagem com a API interceptada', async ({ page }) => {
  await openApp(page)
  const api = await mockChatApi(page, { text: 'Resposta mockada.' })
  const composer = page.getByPlaceholder('Digite uma mensagem')

  await composer.fill('Olá, E2E')
  await composer.press('Enter')

  await expect(page.getByText('Resposta mockada.')).toBeVisible()
  expect(api.request?.model).toBe('deepseek-flash')
  expect(JSON.stringify(api.request?.messages)).toContain('Olá, E2E')
})

test('troca o idioma e mantém a escolha', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'Configurações', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Configurações' })).toBeVisible()

  await page.getByRole('button', { name: 'Idioma', exact: true }).click()
  await page.getByRole('option', { name: 'Inglês' }).click()

  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'New chat', exact: true })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('button', { name: 'New chat', exact: true })).toBeVisible()
})

test('abre configurações e o card de tokens', async ({ page }) => {
  await openApp(page)
  await mockChatApi(page, {
    text: 'Resposta com uso.',
    inputTokens: 100,
    cacheReadTokens: 200,
    outputTokens: 20,
    thinkingTokens: 5,
  })
  const composer = page.getByPlaceholder('Digite uma mensagem')

  await composer.fill('Mostre o uso')
  await composer.press('Enter')
  await expect(page.getByText('Resposta com uso.')).toBeVisible()

  await page.getByText('Resposta com uso.').hover()
  await page.getByRole('button', { name: 'Uso de tokens', exact: true }).click()
  const card = page.getByRole('dialog', { name: 'Uso de tokens' })
  await expect(card).toContainText('Cota utilizada')
  await expect(card).toContainText('Entrada · Acerto no cache')
  await expect(card).toContainText('Inclui raciocínio')
  await expect(card).toContainText('Contexto usado até este turno')

  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Configurações', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Configurações' })).toBeVisible()
  await page.getByRole('tab', { name: 'Dados', exact: true }).click()
  await expect(page.getByText('Acesso à API')).toBeVisible()
  await expect(page.getByText('Chave de API', { exact: true })).toBeVisible()
})

test('foco e atalhos de teclado', async ({ page }) => {
  await openApp(page)
  const composer = page.getByPlaceholder('Digite uma mensagem')
  await composer.blur()

  await page.keyboard.press('/')
  const search = page.getByRole('searchbox', { name: 'Buscar conversas' })
  await expect(search).toBeFocused()
  await search.fill('teste')
  await search.press('Escape')
  await expect(search).toHaveValue('')
  await search.blur()

  await page.keyboard.press('?')
  const help = page.getByRole('dialog', { name: 'Atalhos de teclado' })
  await expect(help).toBeVisible()
  await expect(help).toContainText('Nova conversa')
  await page.keyboard.press('Escape')
  await expect(help).toBeHidden()

  await page.keyboard.press('Alt+c')
  await expect(composer).toBeFocused()
  await composer.blur()

  await page.keyboard.press('Alt+n')
  await expect(page.getByText('Como posso ajudar?')).toBeVisible()
  await expect(composer).toBeFocused()
})
