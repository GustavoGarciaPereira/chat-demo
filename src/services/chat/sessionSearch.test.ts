import { describe, expect, it } from 'vitest'
import { filterSessions, normalizeSearch } from './sessionSearch.js'

const sessions = [
  { id: '1', title: 'Configuração do projeto' },
  { id: '2', title: 'Entendendo bancos de dados' },
  { id: '3', title: '如何配置项目' },
]

describe('normalizeSearch', () => {
  it('ignores case and diacritics', () => {
    expect(normalizeSearch('Configuração')).toBe('configuracao')
    expect(normalizeSearch('  BANCOS  ')).toBe('  bancos  ')
  })
})

describe('filterSessions', () => {
  it('returns the original list for an empty query', () => {
    expect(filterSessions(sessions, '')).toBe(sessions)
    expect(filterSessions(sessions, '   ')).toBe(sessions)
  })

  it('matches titles without case or accent sensitivity', () => {
    expect(filterSessions(sessions, 'configuracao').map((item) => item.id)).toEqual(['1'])
    expect(filterSessions(sessions, 'BANCOS').map((item) => item.id)).toEqual(['2'])
    expect(filterSessions(sessions, '项目').map((item) => item.id)).toEqual(['3'])
  })

  it('returns no results when nothing matches', () => {
    expect(filterSessions(sessions, 'inexistente')).toEqual([])
  })
})
