import { useState } from 'react'
import { useIsMobile } from '../../app/viewport.js'
import { useTranslate } from '../../i18n/index.js'
import { IconCodeOutline16, IconLightbulbOutline16, IconPaperclipOutline16 } from '../base/icons.js'
import { ChatInput } from '../chatInput/ChatInput.js'
import { MobileHeader } from './MobileHeader.js'
import styles from './Welcome.module.css'

const SUGGESTIONS = [
  {
    key: 'welcomeSuggestionExplain',
    promptKey: 'welcomeSuggestionExplainPrompt',
    icon: <IconLightbulbOutline16 />,
  },
  {
    key: 'welcomeSuggestionSummarize',
    promptKey: 'welcomeSuggestionSummarizePrompt',
    icon: <IconPaperclipOutline16 />,
  },
  {
    key: 'welcomeSuggestionCode',
    promptKey: 'welcomeSuggestionCodePrompt',
    icon: <IconCodeOutline16 />,
  },
] as const

/** 新对话：问候语 + 建议 + 输入框。桌面端居中；移动端输入框吸底 */
export const Welcome = () => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const [seed, setSeed] = useState<{ id: number; text: string }>()
  return (
    <div className={styles.container}>
      {isMobile ? <MobileHeader /> : null}
      <div className={styles.welcome}>
        <div className={styles.greeting}>{t('welcomeMessageChat250808')}</div>
        <div className={styles.subtitle}>{t('welcomeSubtitle')}</div>
        <div className={styles.suggestions}>
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion.key}
              type="button"
              className={styles.suggestion}
              onClick={() => setSeed({ id: Date.now(), text: t(suggestion.promptKey) })}
            >
              <span className={styles.suggestionIcon}>{suggestion.icon}</span>
              <span className={styles.suggestionText}>{t(suggestion.key)}</span>
            </button>
          ))}
        </div>
        <ChatInput sessionId={null} seed={seed} />
        {isMobile ? <div className={styles.caveat}>{t('contentCaveat')}</div> : null}
      </div>
    </div>
  )
}
