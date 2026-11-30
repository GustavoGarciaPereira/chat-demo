import { useSettings } from '../services/settings.js'
import { en } from './en.js'
import { LOCALES, type Locale } from './locales.js'
import { pt } from './pt.js'
import { zh } from './zh.js'

export type TranslationKey = keyof typeof zh
export type TranslationParams = Record<string, string | number>
export type TranslationMessage = { key: TranslationKey; params?: TranslationParams }
/** 带文字链接的提示：link 跟在正文后，在新窗口打开；type 为 error 时前面带错误图标 */
export type LinkedMessage = TranslationMessage & {
  type?: 'error'
  link?: { key: TranslationKey; href: string }
}

export const isTranslationKey = (key: unknown): key is TranslationKey =>
  typeof key === 'string' && Object.hasOwn(zh, key)

const createTranslate =
  (messages: Record<TranslationKey, string>) =>
  (key: TranslationKey, params?: TranslationParams): string =>
    messages[key].replace(/\{(\w+)\}/g, (placeholder, name: string) => {
      const value = params?.[name]
      return typeof value === 'string' || typeof value === 'number' ? String(value) : placeholder
    })

const MESSAGES: Record<Locale, Record<TranslationKey, string>> = {
  'zh-CN': zh,
  'en-US': en,
  'pt-BR': pt,
}

const translators = Object.fromEntries(
  LOCALES.map((locale) => [locale, createTranslate(MESSAGES[locale])])
) as Record<Locale, (key: TranslationKey, params?: TranslationParams) => string>

/** 组件订阅语言变化；普通函数在调用时读取当前语言。 */
export const useTranslate = () => useSettings((state) => translators[state.locale])

export const translate = (key: TranslationKey, params?: TranslationParams): string =>
  translators[useSettings.getState().locale](key, params)
