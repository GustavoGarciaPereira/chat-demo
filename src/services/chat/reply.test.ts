import { describe, expect, it } from 'vitest'
import { canContinueReply, getContextRounds, getReplyText, settleReply } from './reply.js'
import type { AssistantMessage, Message, UserMessage } from './types.js'

const user = (id: string): UserMessage => ({
  id,
  role: 'user',
  content: `Pergunta ${id}`,
  files: [],
  createdAt: 1,
})

const assistant = (id: string, overrides: Partial<AssistantMessage> = {}): AssistantMessage => ({
  id,
  role: 'assistant',
  createdAt: 2,
  model: 'deepseek-flash',
  thinking: false,
  search: false,
  prefix: true,
  status: 'done',
  stopReason: 'end_turn',
  blocks: [{ type: 'text', text: `Resposta ${id}` }],
  ...overrides,
})

describe('getContextRounds', () => {
  it('keeps only usable question and answer pairs', () => {
    const history: Message[] = [
      user('u1'),
      assistant('a1'),
      user('u2'),
      assistant('a2', { status: 'stopped' }),
      user('u3'),
      assistant('a3', { status: 'error' }),
      user('u4'),
      assistant('a4', { stopReason: 'refusal' }),
      user('u5'),
      assistant('a5', {
        blocks: [{ type: 'text', text: 'Template', isTemplate: true }],
      }),
      user('u6'),
      assistant('a6', { blocks: [] }),
    ]

    expect(getContextRounds(history).map(([question, reply]) => [question.id, reply.id])).toEqual([
      ['u1', 'a1'],
      ['u2', 'a2'],
    ])
  })
})

describe('canContinueReply', () => {
  it('allows stopped answers and answers cut by the token limit', () => {
    expect(canContinueReply(assistant('stopped', { status: 'stopped' }))).toBe(true)
    expect(canContinueReply(assistant('limit', { stopReason: 'max_tokens' }))).toBe(true)
  })

  it('rejects completed, failed, refused, tool-based and template answers', () => {
    expect(canContinueReply(assistant('done'))).toBe(false)
    expect(canContinueReply(assistant('error', { status: 'error' }))).toBe(false)
    expect(canContinueReply(assistant('refusal', { stopReason: 'refusal' }))).toBe(false)
    expect(
      canContinueReply(
        assistant('tool', {
          blocks: [
            {
              type: 'server_tool_use',
              id: 'tool-1',
              name: 'deepseek_web_search',
              input: { action: 'search', queries: ['teste'] },
              kind: 'search',
              caller: { type: 'direct' },
            },
          ],
        })
      )
    ).toBe(false)
    expect(
      canContinueReply(
        assistant('template', {
          blocks: [{ type: 'text', text: 'Template', isTemplate: true }],
        })
      )
    ).toBe(false)
    expect(canContinueReply(assistant('no-prefix', { prefix: false }))).toBe(false)
  })
})

describe('settleReply', () => {
  it('closes an unfinished thinking block', () => {
    const reply = assistant('thinking', {
      blocks: [{ type: 'thinking', thinking: 'Raciocinando...', startedAt: 10 }],
    })

    expect(settleReply(reply, 'done', 500).blocks[0]).toMatchObject({
      type: 'thinking',
      startedAt: 10,
      endedAt: 500,
    })
  })

  it('drops text and thinking on a refusal but keeps tool blocks', () => {
    const reply = assistant('refusal', {
      stopReason: 'refusal',
      blocks: [
        { type: 'thinking', thinking: 'Raciocinando...', startedAt: 10 },
        { type: 'text', text: 'Resposta parcial' },
        {
          type: 'server_tool_use',
          id: 'tool-1',
          name: 'deepseek_read_url',
          input: { action: 'read_link', url: 'https://example.com' },
          kind: 'read_link',
          caller: { type: 'direct' },
        },
      ],
    })

    const settled = settleReply(reply, 'done', 500)

    expect(settled.blocks).toHaveLength(1)
    expect(settled.blocks[0]?.type).toBe('server_tool_use')
  })
})

describe('getReplyText', () => {
  it('joins text blocks and ignores thinking and tools', () => {
    const reply = assistant('text', {
      blocks: [
        { type: 'text', text: 'Olá, ' },
        { type: 'thinking', thinking: 'ignorar' },
        { type: 'text', text: 'mundo!' },
      ],
    })

    expect(getReplyText(reply)).toBe('Olá, mundo!')
  })
})
