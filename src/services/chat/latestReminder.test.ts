import { afterEach, describe, expect, it } from 'vitest'
import { useSettings } from '../settings.js'
import {
  createLatestReminder,
  LatestReminderError,
  normalizeLatestReminder,
  validateLatestReminder,
} from './latestReminder.js'
import { toRequestMessages } from './reply.js'
import type { AssistantMessage, UserMessage } from './types.js'

const DATE = new Date(2026, 10, 29, 12, 0, 0)
const originalLocale = useSettings.getState().locale

afterEach(() => {
  useSettings.setState({ locale: originalLocale })
})

describe('createLatestReminder', () => {
  it('uses the supported Portuguese language name and capitalized weekday', () => {
    useSettings.setState({ locale: 'pt-BR' })
    expect(createLatestReminder({ locale: 'pt-BR', location: null }, DATE)).toBe(
      '2026-11-29,Domingo,,Web,português'
    )
  })

  it('keeps English unchanged', () => {
    useSettings.setState({ locale: 'en-US' })
    expect(createLatestReminder({ locale: 'en-US', location: null }, DATE)).toBe(
      '2026-11-29,Sunday,,Web,English'
    )
  })

  it('keeps Chinese unchanged', () => {
    useSettings.setState({ locale: 'zh-CN' })
    expect(createLatestReminder({ locale: 'zh-CN', location: null }, DATE)).toBe(
      '2026-11-29,星期日,,Web,中文'
    )
  })

  it('localizes Chinese locations for non-Chinese locales', () => {
    expect(
      createLatestReminder(
        { locale: 'en-US', location: { region: 'CN', province: '110000', city: '110100' } },
        DATE
      )
    ).toBe('2026-11-29,Sunday,Beijing,Web,English')
    expect(
      createLatestReminder(
        { locale: 'pt-BR', location: { region: 'CN', province: '310000' } },
        DATE
      )
    ).toBe('2026-11-29,Domingo,Xangai,Web,português')
    expect(
      createLatestReminder(
        { locale: 'zh-CN', location: { region: 'CN', province: '310000' } },
        DATE
      )
    ).toBe('2026-11-29,星期日,上海市,Web,中文')
  })
})

describe('normalizeLatestReminder', () => {
  it('repairs the old Portuguese language and weekday casing', () => {
    expect(normalizeLatestReminder('2026-11-29,domingo,,Web,Português')).toBe(
      '2026-11-29,Domingo,,Web,português'
    )
  })

  it('leaves valid reminders unchanged', () => {
    expect(normalizeLatestReminder('2026-11-29,Domingo,,Web,português')).toBe(
      '2026-11-29,Domingo,,Web,português'
    )
    expect(normalizeLatestReminder('2026-11-29,Sunday,,Web,English')).toBe(
      '2026-11-29,Sunday,,Web,English'
    )
  })
})

describe('validateLatestReminder', () => {
  it('accepts valid reminders in the supported languages', () => {
    expect(validateLatestReminder('2026-11-29,Domingo,,Web,português')).toEqual({ valid: true })
    expect(validateLatestReminder('2026-11-29,Sunday,,Web,English')).toEqual({ valid: true })
    expect(validateLatestReminder('2026-11-29,星期日,,Web,中文')).toEqual({ valid: true })
  })

  it('accepts a location containing commas', () => {
    expect(validateLatestReminder('2026-11-29,Domingo,São Paulo, Brasil,Web,português')).toEqual({
      valid: true,
    })
  })

  it('rejects the old lowercase weekday', () => {
    expect(validateLatestReminder('2026-11-29,domingo,,Web,português')).toEqual({
      valid: false,
      code: 'weekday',
    })
  })

  it('rejects the old capitalized language', () => {
    expect(validateLatestReminder('2026-11-29,Domingo,,Web,Português')).toEqual({
      valid: false,
      code: 'language',
    })
  })

  it('rejects a weekday that does not match the date', () => {
    expect(validateLatestReminder('2026-11-30,Domingo,,Web,português')).toEqual({
      valid: false,
      code: 'weekday',
    })
  })

  it('rejects malformed dates and platforms', () => {
    expect(validateLatestReminder('2026-02-30,Domingo,,Web,português')).toEqual({
      valid: false,
      code: 'date',
    })
    expect(validateLatestReminder('2026-11-29,Domingo,,Mobile,português')).toEqual({
      valid: false,
      code: 'platform',
    })
    expect(validateLatestReminder('2026-11-29,Domingo,,Web')).toEqual({
      valid: false,
      code: 'format',
    })
  })
})

describe('toRequestMessages', () => {
  const user: UserMessage = {
    id: 'u1',
    role: 'user',
    content: 'Pergunta anterior',
    files: [],
    createdAt: 1,
  }
  const question: UserMessage = {
    id: 'u2',
    role: 'user',
    content: 'Nova pergunta',
    files: [],
    createdAt: 3,
  }

  const replyWithReminder = (latestReminder: string): AssistantMessage => ({
    id: 'a1',
    role: 'assistant',
    createdAt: 2,
    model: 'deepseek-flash',
    thinking: false,
    search: false,
    prefix: true,
    status: 'done',
    stopReason: 'end_turn',
    latestReminder,
    blocks: [{ type: 'text', text: 'Resposta anterior.' }],
  })

  it('normalizes a historical reminder before sending the request', () => {
    useSettings.setState({ locale: 'pt-BR' })
    const messages = toRequestMessages(
      [user, replyWithReminder('2026-11-29,domingo,,Web,Português')],
      question
    )

    expect(messages[0]).toEqual({
      role: 'latest_reminder',
      content: '2026-11-29,Domingo,,Web,português',
    })
  })

  it('throws for a reminder that cannot be normalized', () => {
    useSettings.setState({ locale: 'pt-BR' })
    const history = [user, replyWithReminder('2026-11-29,domingo,,Web,Português (Brasil)')]

    expect(() => toRequestMessages(history, question)).toThrow(LatestReminderError)
  })
})
