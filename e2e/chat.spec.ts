import { expect, test, type Page } from '@playwright/test'

const API_PATTERN = '**/anthropic/v1/messages*'

type MockReply = {
  text: string
  model?: string
  inputTokens?: number
  cacheReadTokens?: number
  outputTokens?: number
  thinkingTokens?: number
}

type MockApi = { request: Record<string, unknown> | null }

const sseBody = (reply: MockReply): string => {
  const model = reply.model ?? 'deepseek-flash'
  const usage = {
    input_tokens: reply.inputTokens ?? 12,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: reply.cacheReadTokens ?? 0,
    output_tokens: reply.outputTokens ?? 2,
    ...(reply.thinkingTokens
      ? { output_tokens_details: { thinking_tokens: reply.thinkingTokens } }
      : {}),
  }
  const events = [
    {
      event: 'message_start',
      data: {
        type: 'message_start',
        message: { id: 'msg-e2e', model, usage: { ...usage, output_tokens: 0 } },
      },
    },
    {
      event: 'content_block_start',
      data: {
        type: 'content_block_start',
        index: 0,
        content_block: { type: 'text', text: '' },
      },
    },
    {
      event: 'content_block_delta',
      data: {
        type: 'content_block_delta',
        index: 0,
        delta: { type: 'text_delta', text: reply.text },
      },
    },
    { event: 'content_block_stop', data: { type: 'content_block_stop', index: 0 } },
    {
      event: 'message_delta',
      data: { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage },
    },
    { event: 'message_stop', data: { type: 'message_stop' } },
  ]
  return events
    .map((event) => `event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`)
    .join('')
}

/** Intercepta o endpoint de mensagens e devolve um SSE determinístico. */
const mockChatApi = async (page: Page, reply: MockReply): Promise<MockApi> => {
  const api: MockApi = { request: null }
  await page.route(API_PATTERN, async (route) => {
    const request = route.request()
    if (request.method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': 'POST, OPTIONS',
        },
      })
      return
    }
    api.request = request.postDataJSON() as Record<string, unknown>
    await route.fulfill({
      status: 200,
      headers: {
        'content-type': 'text/event-stream',
        'access-control-allow-origin': '*',
      },
      body: sseBody(reply),
    })
  })
  return api
}

/** Primeira visita: define chave e idioma sem sobrescrever escolhas posteriores. */
const openApp = async (page: Page, locale = 'pt-BR'): Promise<void> => {
  await page.addInitScript((initialLocale) => {
    if (!localStorage.getItem('chat-demo:api-key')) {
      localStorage.setItem('chat-demo:api-key', 'sk-test-e2e')
    }
    if (!localStorage.getItem('chat-demo:locale')) {
      localStorage.setItem('chat-demo:locale', initialLocale)
    }
  }, locale)
  await page.goto('/')
}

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
