import { create } from 'zustand'

/** 侧边栏搜索框的待处理聚焦请求；展开侧边栏后消费一次。 */
export const useSessionSearchFocus = create(() => ({ pending: false }))

export const requestSessionSearchFocus = () => useSessionSearchFocus.setState({ pending: true })

export const consumeSessionSearchFocus = () => useSessionSearchFocus.setState({ pending: false })
