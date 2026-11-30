import { create } from 'zustand'

/** 输入框的待处理聚焦请求；切换会话或新建对话后消费一次。 */
export const useComposerFocus = create(() => ({ pending: false }))

export const requestComposerFocus = () => useComposerFocus.setState({ pending: true })

export const consumeComposerFocus = () => useComposerFocus.setState({ pending: false })
