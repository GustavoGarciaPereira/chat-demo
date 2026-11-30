/** 注册离线缓存；开发模式和 file:// 不注册，避免影响 HMR 或产生无效请求。 */
export const registerServiceWorker = () => {
  if (process.env.NODE_ENV !== 'production' || location.protocol === 'file:') {
    return
  }
  if (!('serviceWorker' in navigator)) {
    return
  }
  window.addEventListener(
    'load',
    () => {
      void navigator.serviceWorker
        .register(new URL('sw.js', document.baseURI), { updateViaCache: 'none' })
        .catch(() => {
          // 离线能力不可用不影响聊天
        })
    },
    { once: true }
  )
}
