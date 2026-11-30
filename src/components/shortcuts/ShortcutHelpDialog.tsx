import { useTranslate, type TranslationKey } from '../../i18n/index.js'
import { Modal } from '../base/Modal.js'
import { closeShortcutHelp, useShortcutHelp } from './shortcutHelpState.js'
import styles from './ShortcutHelpDialog.module.css'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

const KEY = {
  cmd: isMac ? '⌘' : 'Ctrl',
  alt: isMac ? '⌥' : 'Alt',
} as const

type ShortcutRow = {
  label: TranslationKey
  /** 同一功能的不同按键组合 */
  groups: string[][]
}

const ROWS: ShortcutRow[] = [
  { label: 'shortcutNewChat', groups: [[KEY.alt, 'N']] },
  { label: 'shortcutFocusComposer', groups: [[KEY.alt, 'C']] },
  {
    label: 'shortcutSearchChats',
    groups: [['/'], [KEY.cmd, 'K']],
  },
  { label: 'shortcutHelp', groups: [['?']] },
]

/** “?” 打开的快捷键速查表。 */
export const ShortcutHelpDialog = () => {
  const t = useTranslate()
  const open = useShortcutHelp((state) => state.open)
  if (!open) {
    return null
  }
  return (
    <Modal
      title={t('shortcutsTitle')}
      closable
      className={styles.dialog}
      onClose={closeShortcutHelp}
    >
      <dl className={styles.list}>
        {ROWS.map(({ label, groups }) => (
          <div key={label} className={styles.row}>
            <dt className={styles.label}>{t(label)}</dt>
            <dd className={styles.keys}>
              {groups.map((group, index) => (
                <span key={group.join('+')} className={styles.group}>
                  {index > 0 ? <span className={styles.or}>{t('shortcutOr')}</span> : null}
                  {group.map((key) => (
                    <kbd key={key} className={styles.key}>
                      {key}
                    </kbd>
                  ))}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className={styles.hint}>{t('shortcutsHint')}</p>
    </Modal>
  )
}
