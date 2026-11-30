import { describe, expect, it } from 'vitest'
import { appendBranch, getVisibleMessages, normalizeSession, selectVersion } from './branches.js'
import type { AssistantMessage, Session, UserMessage } from './types.js'

const user = (id: string, content = 'Pergunta'): UserMessage => ({
  id,
  role: 'user',
  content,
  files: [],
  createdAt: 1,
})

const assistant = (id: string, content = 'Resposta'): AssistantMessage => ({
  id,
  role: 'assistant',
  createdAt: 2,
  model: 'deepseek-flash',
  thinking: false,
  search: false,
  prefix: true,
  status: 'done',
  stopReason: 'end_turn',
  blocks: [{ type: 'text', text: content }],
})

const linearSession = (): Session => ({
  id: 'session',
  title: 'Teste',
  createdAt: 1,
  updatedAt: 1,
  messages: [user('u1'), assistant('a1')],
})

describe('normalizeSession', () => {
  it('turns a legacy linear message list into a branch', () => {
    const normalized = normalizeSession(linearSession())

    expect(normalized.rootMessageId).toBe('u1')
    expect(normalized.messages[0]).toMatchObject({
      id: 'u1',
      parentId: null,
      selectedChildId: 'a1',
    })
    expect(normalized.messages[1]).toMatchObject({
      id: 'a1',
      parentId: 'u1',
    })
  })
})

describe('appendBranch', () => {
  it('adds a sibling answer and selects it without discarding the old one', () => {
    const session: Session = {
      ...linearSession(),
      rootMessageId: 'u1',
      messages: [
        { ...user('u1'), parentId: null, selectedChildId: 'a1' },
        { ...assistant('a1'), parentId: 'u1' },
      ],
    }

    const updated = appendBranch(session, 'u1', [assistant('a2', 'Nova resposta')])

    expect(updated.messages.map((message) => message.id)).toEqual(['u1', 'a1', 'a2'])
    expect(updated.messages.find((message) => message.id === 'u1')?.selectedChildId).toBe('a2')
    expect(getVisibleMessages(updated).map((message) => message.id)).toEqual(['u1', 'a2'])
  })

  it('switches between sibling versions using the visible branch', () => {
    const session: Session = {
      ...linearSession(),
      rootMessageId: 'u1',
      messages: [
        { ...user('u1'), parentId: null, selectedChildId: 'a1' },
        { ...assistant('a1'), parentId: 'u1' },
        { ...assistant('a2'), parentId: 'u1' },
      ],
    }
    const withNewVersion = {
      ...session,
      messages: session.messages.map((message) =>
        message.id === 'u1' ? { ...message, selectedChildId: 'a2' } : message
      ),
    }

    const selected = selectVersion(withNewVersion, 'a1')

    expect(getVisibleMessages(selected).map((message) => message.id)).toEqual(['u1', 'a1'])
  })
})
