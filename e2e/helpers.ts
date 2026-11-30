import { type Page } from '@playwright/test'

const API_PATTERN = '**/anthropic/v1/messages*'

export type MockReply = {
  text: string
  model?: string
  inputTokens?: number
  cacheReadTokens?: number
  outputTokens?: number
  thinkingTokens?: number
}

export type MockApi = { request: Record<string, unknown> | null }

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
export const mockChatApi = async (page: Page, reply: MockReply): Promise<MockApi> => {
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
export const openApp = async (page: Page, locale = 'pt-BR'): Promise<void> => {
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
