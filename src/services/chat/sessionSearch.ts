/** 搜索时忽略大小写和重音，方便输入 “configuracao” 找到 “Configuração”。 */
export const normalizeSearch = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** 按标题过滤会话；空查询返回原列表。 */
export const filterSessions = <T extends { title: string }>(sessions: T[], query: string): T[] => {
  const needle = normalizeSearch(query.trim())
  return needle
    ? sessions.filter((session) => normalizeSearch(session.title).includes(needle))
    : sessions
}
