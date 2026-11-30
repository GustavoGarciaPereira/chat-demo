import { useState } from 'react'
import clsx from 'clsx'
import { IconEditOutline16, IconTrashOutline16 } from '../base/icons.js'
import { setApiKey, useSettings } from '../../services/settings.js'
import { useIsMobile } from '../../app/viewport.js'
import { Button } from '../base/Button.js'
import { IconButton } from '../base/IconButton.js'
import { Modal } from '../base/Modal.js'
import { showToast } from '../base/toastState.js'
import { useApiKeyForm } from './useApiKeyForm.js'
import { useTranslate } from '../../i18n/index.js'
import styles from './Settings.module.css'

/** API Key 的编辑状态：输入框与移动端底部的「确定」按钮共用 */
export const useApiKeyEditor = () => {
  const apiKey = useSettings((state) => state.apiKey)
  const [editing, setEditing] = useState(false)
  const form = useApiKeyForm(() => setEditing(false))
  return { apiKey, editing, setEditing, form, showInput: !apiKey || editing }
}

type ApiKeyEditor = ReturnType<typeof useApiKeyEditor>

/** API Key：保存后只显示掩码，点编辑按钮才能重新输入 */
export const ApiKeyField = ({ editor }: { editor: ApiKeyEditor }) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const { apiKey, editing, setEditing, form, showInput } = editor
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const remove = () => {
    setApiKey(null)
    setConfirmingDelete(false)
    setEditing(false)
    showToast({ key: 'apiKeyDeleted' })
  }

  return (
    <>
      <div className={styles.cell}>
        <div className={styles.apiKey}>
          <div className={styles.labelRow}>
            <div className={styles.label}>{t('apiKeyLabel')}</div>
            <span
              className={clsx(
                styles.apiKeyStatus,
                apiKey ? styles.statusSaved : styles.statusMissing
              )}
              role="status"
            >
              <span className={styles.statusDot} aria-hidden />
              {t(apiKey ? 'apiKeyStatusSaved' : 'apiKeyStatusMissing')}
            </span>
          </div>
          {apiKey && !editing ? (
            <div className={styles.apiKeySaved}>
              <span className={styles.apiKeyMask}>{'*'.repeat(apiKey.length)}</span>
              <div className={styles.apiKeyActions}>
                <IconButton
                  tone="primary"
                  icon={<IconEditOutline16 />}
                  tooltip={t('apiKeyEdit')}
                  onClick={() => setEditing(true)}
                />
                <IconButton
                  icon={<IconTrashOutline16 />}
                  tooltip={t('apiKeyDelete')}
                  onClick={() => setConfirmingDelete(true)}
                />
              </div>
            </div>
          ) : (
            <div className={styles.apiKeyInput}>
              <input
                type="password"
                placeholder={t('apiKeyPlaceholder')}
                autoComplete="off"
                spellCheck={false}
                // 移动端打开设置时不弹键盘，点编辑后才聚焦
                autoFocus={!isMobile || editing}
                value={form.value}
                onChange={(event) => form.setValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                    void form.submit()
                  }
                }}
                onBlur={() => {
                  // 修改时没输入就离开，回到已保存的状态
                  if (apiKey && !form.value.trim()) {
                    setEditing(false)
                  }
                }}
              />
              {!isMobile && form.value.trim() ? (
                <>
                  <span className={styles.divider} />
                  <button
                    type="button"
                    className={styles.confirm}
                    disabled={form.verifying}
                    // 保持输入框焦点
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => void form.submit()}
                  >
                    {form.verifying ? t('apiKeyVerifying') : t('confirm')}
                  </button>
                </>
              ) : null}
            </div>
          )}
          {showInput && form.error ? <div className={styles.error}>{form.error}</div> : null}
        </div>
      </div>
      {confirmingDelete ? (
        <Modal
          title={t('apiKeyDeleteTitle')}
          onClose={() => setConfirmingDelete(false)}
          footer={
            <div className={styles.deleteActions}>
              <Button variant="outlined" autoFocus onClick={() => setConfirmingDelete(false)}>
                {t('cancel')}
              </Button>
              <Button variant="danger" onClick={remove}>
                {t('apiKeyDelete')}
              </Button>
            </div>
          }
        >
          {t('apiKeyDeleteDescription')}
        </Modal>
      ) : null}
    </>
  )
}

/** 移动端：输入 API Key 时在选项下方显示整行「确定」 */
export const ApiKeyConfirm = ({ editor: { showInput, form } }: { editor: ApiKeyEditor }) => {
  const t = useTranslate()
  return showInput && form.value.trim() ? (
    <button
      type="button"
      className={styles.mobileConfirm}
      disabled={form.verifying}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => void form.submit()}
    >
      {form.verifying ? t('apiKeyVerifying') : t('confirm')}
    </button>
  ) : null
}
