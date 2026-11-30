/** 支持的界面语言。新增语言时补充文案与 LOCALE_META。 */
export const LOCALES = ['zh-CN', 'en-US', 'pt-BR'] as const

export type Locale = (typeof LOCALES)[number]

type LocaleMeta = {
  /** Intl 使用的 BCP 47 标签 */
  intl: string
  /** 语言选择器与 HTML lang 使用的标签 */
  htmlLang: string
  /** 选择器标签的翻译 key */
  labelKey: 'settingsLocaleZhCN' | 'settingsLocaleEnUS' | 'settingsLocalePtBR'
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  'zh-CN': { intl: 'zh-CN', htmlLang: 'zh-CN', labelKey: 'settingsLocaleZhCN' },
  'en-US': { intl: 'en-US', htmlLang: 'en', labelKey: 'settingsLocaleEnUS' },
  'pt-BR': { intl: 'pt-BR', htmlLang: 'pt-BR', labelKey: 'settingsLocalePtBR' },
}

export const DEFAULT_LOCALE: Locale = 'en-US'

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value)

/** 按浏览器语言选择最接近的界面语言。 */
export const resolveLocale = (language: string): Locale => {
  const normalized = language.toLowerCase()
  return normalized.startsWith('zh')
    ? 'zh-CN'
    : normalized.startsWith('pt')
      ? 'pt-BR'
      : DEFAULT_LOCALE
}
