import { useEffect, useRef, useState, type MouseEvent } from 'react'

/** 仅触摸设备用：点消息显示操作，点外部关闭；键盘用户仍由 :focus-within 显示。 */
const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches

const isInteractive = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest(
    'a, button, input, textarea, select, [role="button"], [contenteditable="true"]'
  ) !== null

export const useTouchActions = <T extends HTMLElement>() => {
  const ref = useRef<T>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) {
      return
    }
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const onClick = (event: MouseEvent<T>) => {
    const selection = window.getSelection()
    if (!isTouch() || (selection && !selection.isCollapsed) || isInteractive(event.target)) {
      return
    }
    setOpen((value) => !value)
  }

  return { ref, open, onClick }
}
