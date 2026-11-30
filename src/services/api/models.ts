import type { ChatModel } from './types.js'

/** 界面和设置支持的模型；新增模型时同步补价格、上下文和文案。 */
export const MODELS: ChatModel[] = ['deepseek-flash', 'deepseek-v4-pro']

export const DEFAULT_MODEL: ChatModel = 'deepseek-flash'

type ModelInfo = {
  labelKey: 'modelFlash' | 'modelV4Pro'
  descriptionKey: 'modelFlashDescription' | 'modelV4ProDescription'
  /** 是否支持图片输入；deepseek-v4-pro 只支持文本 */
  vision: boolean
}

export const MODEL_INFO: Record<ChatModel, ModelInfo> = {
  'deepseek-flash': {
    labelKey: 'modelFlash',
    descriptionKey: 'modelFlashDescription',
    vision: true,
  },
  'deepseek-v4-pro': {
    labelKey: 'modelV4Pro',
    descriptionKey: 'modelV4ProDescription',
    vision: false,
  },
}

export const isChatModel = (value: unknown): value is ChatModel =>
  typeof value === 'string' && MODELS.includes(value as ChatModel)
