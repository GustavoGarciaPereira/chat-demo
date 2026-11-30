import { useState } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import { useTranslate } from '../../i18n/index.js'
import { DEFAULT_MODEL, MODEL_INFO, MODELS } from '../../services/api/models.js'
import { setModel, setSearch, setThinking, useSettings } from '../../services/settings.js'
import { useAnchoredPosition, useDismiss } from '../base/anchored.js'
import {
  IconGlobeLanguageOutline14,
  IconOptionsOutline16,
  IconThinkOutline14,
} from '../base/icons.js'
import styles from './ComposerOptions.module.css'

const OptionRow = ({
  icon,
  label,
  description,
  checked,
  onChange,
}: {
  icon: React.ReactNode
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    className={clsx(styles.option, checked && styles.checked)}
    onClick={() => onChange(!checked)}
  >
    <span className={styles.icon}>{icon}</span>
    <span className={styles.text}>
      <span className={styles.label}>{label}</span>
      <span className={styles.description}>{description}</span>
    </span>
    <span className={styles.switch} aria-hidden />
  </button>
)

/** Composer options: thinking and search live behind a single quiet control. */
export const ComposerOptions = () => {
  const t = useTranslate()
  const thinking = useSettings((state) => state.thinking)
  const search = useSettings((state) => state.search)
  const model = useSettings((state) => state.model)
  const [open, setOpen] = useState(false)
  const { anchorRef, floatingRef, position } = useAnchoredPosition<
    HTMLButtonElement,
    HTMLDivElement
  >(open, { side: 'top', align: 'start', offset: 8, maxHeight: 320, minSpace: 120 })
  useDismiss(open, [anchorRef, floatingRef], () => setOpen(false))
  const active = thinking || search || model !== DEFAULT_MODEL

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        className={clsx(styles.trigger, active && styles.active)}
        aria-label={t('composerOptions')}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <IconOptionsOutline16 />
        <span className={styles.triggerLabel}>{t('composerOptions')}</span>
        {active ? <span className={styles.dot} aria-hidden /> : null}
      </button>
      {open
        ? createPortal(
            <div
              ref={floatingRef}
              className={styles.popover}
              style={position ?? { top: 0, left: 0, visibility: 'hidden' }}
              role="dialog"
              aria-label={t('composerOptions')}
            >
              <div className={styles.title}>{t('modelLabel')}</div>
              <div className={styles.models} role="group" aria-label={t('modelLabel')}>
                {MODELS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={value === model}
                    className={clsx(styles.model, value === model && styles.modelActive)}
                    onClick={() => setModel(value)}
                  >
                    <span className={styles.modelName}>{t(MODEL_INFO[value].labelKey)}</span>
                    <span className={styles.modelHint}>{t(MODEL_INFO[value].descriptionKey)}</span>
                  </button>
                ))}
              </div>
              <div className={styles.separator} />
              <div className={styles.title}>{t('composerOptions')}</div>
              <OptionRow
                icon={<IconThinkOutline14 />}
                label={t('thinkingSwitch')}
                description={t('thinkingOptionDescription')}
                checked={thinking}
                onChange={setThinking}
              />
              <OptionRow
                icon={<IconGlobeLanguageOutline14 />}
                label={t('search')}
                description={t('searchOptionDescription')}
                checked={search}
                onChange={setSearch}
              />
            </div>,
            document.body
          )
        : null}
    </>
  )
}
