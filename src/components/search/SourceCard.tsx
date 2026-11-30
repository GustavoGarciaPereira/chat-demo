import clsx from 'clsx'
import { formatLocalDate } from '../../i18n/format.js'
import type { Locale } from '../../i18n/locales.js'
import type { Source } from '../../services/chat/view.js'
import { useSettings } from '../../services/settings.js'
import { SiteLogo } from './SiteLogo.js'
import styles from './SourceCard.module.css'

/** 使用界面语言的日期格式；无法解析的日期原样显示 */
const formatPublishedAt = (value: string | null, locale: Locale) =>
  value ? (formatLocalDate(value, locale) ?? value) : ''

/**
 * 搜索结果卡片：站点图标与名称、日期、标题、摘要。
 * 元数据缺失时省略摘要，图标使用链接图标兜底。
 */
export const SourceCard = ({ source, className }: { source: Source; className?: string }) => {
  const locale = useSettings((state) => state.locale)
  const date = formatPublishedAt(source.publishedAt, locale)
  return (
    <a className={styles.anchor} href={source.url} target="_blank" rel="noreferrer">
      <div className={clsx(styles.card, className)}>
        <div className={styles.meta}>
          <SiteLogo url={source.siteIcon} className={styles.siteIcon} />
          {source.siteName ? <span className={styles.siteName}>{source.siteName}</span> : null}
          {source.siteName && date ? <span className={styles.divider} /> : null}
          {date ? <span className={styles.date}>{date}</span> : null}
        </div>
        <div className={styles.title}>{source.title}</div>
        {source.snippet ? <div className={styles.snippet}>{source.snippet}</div> : null}
      </div>
    </a>
  )
}
