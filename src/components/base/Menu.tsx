import clsx from 'clsx'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useAnchoredPosition, useDismiss } from './anchored.js'
import styles from './Menu.module.css'

export type MenuOption = {
  key: string
  label: string
  icon: ReactNode
  danger?: boolean
  onSelect: () => void
}

/** 点击触发，向下展开；点外部或 Esc 关闭 */
export const Menu = ({
  options,
  onOpenChange,
  children,
}: {
  options: MenuOption[]
  onOpenChange?: (open: boolean) => void
  children: (props: {
    open: boolean
    toggle: () => void
    triggerProps: { 'aria-haspopup': 'menu'; 'aria-expanded': boolean }
  }) => ReactNode
}) => {
  const [open, setOpen] = useState(false)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  const setMenuOpen = (next: boolean) => {
    setOpen(next)
    onOpenChange?.(next)
  }
  const close = () => setMenuOpen(false)
  // 左侧对齐并再左移 5px，让菜单文字与触发元素图标对齐
  const { anchorRef, floatingRef, position } = useAnchoredPosition<HTMLSpanElement, HTMLDivElement>(
    open,
    { align: 'start', alignOffset: -5, offset: 4 }
  )
  useDismiss(open, [anchorRef, floatingRef], close)

  useEffect(() => {
    if (open) {
      itemRefs.current[0]?.focus()
    }
  }, [open])

  const focusTrigger = () => {
    anchorRef.current
      ?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      ?.focus()
  }

  const selectOption = (option: MenuOption) => {
    close()
    // Give the trigger a stable focus target before an action may open a modal.
    focusTrigger()
    option.onSelect()
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        focusTrigger()
      }
    })
  }

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      event.nativeEvent.stopPropagation()
      close()
      focusTrigger()
      return
    }
    if (event.key === 'Tab') {
      close()
      focusTrigger()
      return
    }
    const items = itemRefs.current.filter((item): item is HTMLDivElement => item !== null)
    if (items.length === 0) {
      return
    }
    const activeIndex = items.findIndex((item) => item === document.activeElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      items[(activeIndex + 1 + items.length) % items.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      const previous =
        activeIndex < 0 ? items.length - 1 : (activeIndex - 1 + items.length) % items.length
      items[previous]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      items[items.length - 1]?.focus()
    } else if ((event.key === 'Enter' || event.key === ' ') && activeIndex >= 0) {
      event.preventDefault()
      items[activeIndex]?.click()
    }
  }

  return (
    <>
      <span
        ref={anchorRef}
        className={styles.anchor}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault()
            setMenuOpen(true)
          }
        }}
      >
        {children({
          open,
          toggle: () => setMenuOpen(!open),
          triggerProps: { 'aria-haspopup': 'menu', 'aria-expanded': open },
        })}
      </span>
      {open
        ? createPortal(
            <div
              ref={floatingRef}
              className={styles.menu}
              style={position ?? undefined}
              role="menu"
              onKeyDown={onMenuKeyDown}
            >
              {options.map((option, index) => (
                <div
                  key={option.key}
                  ref={(element) => {
                    itemRefs.current[index] = element
                  }}
                  role="menuitem"
                  tabIndex={-1}
                  className={clsx(styles.option, option.danger && styles.danger)}
                  onClick={() => selectOption(option)}
                >
                  <span className={styles.icon}>{option.icon}</span>
                  {option.label}
                </div>
              ))}
            </div>,
            document.body
          )
        : null}
    </>
  )
}
