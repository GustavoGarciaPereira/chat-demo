import { useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import { formatMoney, formatTokens, formatUnitPrice } from '../../i18n/format.js'
import { useTranslate } from '../../i18n/index.js'
import { MODEL_INFO } from '../../services/api/models.js'
import type { AssistantMessage } from '../../services/chat/types.js'
import { getUsageSummary, type UsageLine } from '../../services/chat/usage.js'
import { useSettings } from '../../services/settings.js'
import { useAnchoredPosition, useDismiss } from '../base/anchored.js'
import { IconButton } from '../base/IconButton.js'
import { IconTokenUsageOutline16 } from '../base/icons.js'
import styles from './TokenUsageButton.module.css'

const LINES = [
  { key: 'usageCacheHit', line: 'cacheHit' },
  { key: 'usageCacheMiss', line: 'cacheMiss' },
  { key: 'usageOutput', line: 'output' },
] as const

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className={styles.row}>
    <span className={styles.rowLabel}>{label}</span>
    <span className={styles.rowValue}>{value}</span>
  </div>
)

/**
 * 回复底部的 token 用量入口：点击后在按钮上方展开费用明细。
 * 没有 usage 或模型没有价格数据时不渲染。
 */
export const TokenUsageButton = ({ message }: { message: AssistantMessage }) => {
  const t = useTranslate()
  const locale = useSettings((state) => state.locale)
  const [open, setOpen] = useState(false)
  const summary = message.usage
    ? getUsageSummary(message.usage, message.model, message.createdAt)
    : null
  const { anchorRef, floatingRef, position } = useAnchoredPosition<HTMLSpanElement, HTMLDivElement>(
    open,
    { side: 'top', align: 'end', offset: 8, maxHeight: 520, minSpace: 400 }
  )
  useDismiss(open, [anchorRef, floatingRef], () => setOpen(false))

  if (!summary) {
    return null
  }

  const tokens = (value: number) => formatTokens(value, locale)
  const money = (value: number) => formatMoney(value, locale)
  const lineValue = (line: UsageLine) => `${tokens(line.tokens)} ${t('usageTokens')}`
  const modelLabel =
    message.model && MODEL_INFO[message.model] ? t(MODEL_INFO[message.model].labelKey) : null

  return (
    <>
      <span ref={anchorRef} className={styles.anchor}>
        <IconButton
          icon={<IconTokenUsageOutline16 />}
          tooltip={open ? undefined : t('tokenUsage')}
          tooltipPlacement="top"
          aria-label={t('tokenUsage')}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={clsx(
            open && styles.active,
            summary.contextLevel === 'warning' && styles.warning,
            summary.contextLevel === 'critical' && styles.critical
          )}
          onClick={() => setOpen((value) => !value)}
        />
      </span>
      {open
        ? createPortal(
            <div
              ref={floatingRef}
              className={styles.card}
              style={position ?? { top: 0, right: 0, visibility: 'hidden' }}
              role="dialog"
              aria-label={t('tokenUsage')}
            >
              <div className={styles.header}>
                <span className={styles.title}>{t('usageQuotaUsed')}</span>
                <span className={styles.badge}>{t('usageFree')}</span>
                <span className={styles.total}>{money(summary.totalCost)}</span>
              </div>
              <div className={styles.subtitle}>
                {modelLabel ? `${modelLabel} · ` : ''}
                {summary.pricingPeriod === 'peak'
                  ? t('usagePeakPricing')
                  : t('usageOffPeakPricing')}
              </div>
              {summary.cacheHitRate !== null ? (
                <div className={styles.stats}>
                  <span>{t('usageCacheHitRate', { rate: summary.cacheHitRate })}</span>
                  <span>{t('usageCacheSaved', { amount: money(summary.cacheSavings) })}</span>
                </div>
              ) : null}
              <div className={styles.groups}>
                {LINES.map(({ key, line }) => (
                  <section key={key} className={styles.group}>
                    <div className={styles.groupTitle}>{t(key)}</div>
                    <Row
                      label={t('usageUnitPrice')}
                      value={`${formatUnitPrice(summary[line].unitPrice, locale)} ${t('usagePerMillionTokens')}`}
                    />
                    <Row label={t('usageTokensUsed')} value={lineValue(summary[line])} />
                    {line === 'output' && summary.thinkingTokens > 0 ? (
                      <Row
                        label={t('usageThinkingTokens')}
                        value={`${tokens(summary.thinkingTokens)} ${t('usageTokens')}`}
                      />
                    ) : null}
                    <Row label={t('usageCost')} value={money(summary[line].cost)} />
                  </section>
                ))}
              </div>
              <div
                className={clsx(
                  styles.footer,
                  summary.contextLevel === 'warning' && styles.footerWarning,
                  summary.contextLevel === 'critical' && styles.footerCritical
                )}
                title={
                  summary.contextWindow > 0
                    ? `${tokens(summary.contextTokens)} / ${tokens(summary.contextWindow)}`
                    : undefined
                }
              >
                <span
                  className={styles.ring}
                  style={{ '--usage-percent': `${summary.contextPercent}%` } as CSSProperties}
                  aria-hidden
                />
                <span>
                  {t('usageContextUsed')}: {summary.contextPercent}%
                </span>
              </div>
              {summary.contextLevel !== 'normal' ? (
                <p
                  className={clsx(
                    styles.hint,
                    summary.contextLevel === 'critical' ? styles.hintCritical : styles.hintWarning
                  )}
                >
                  {t(
                    summary.contextLevel === 'critical'
                      ? 'usageContextCritical'
                      : 'usageContextWarning',
                    { percent: summary.contextPercent }
                  )}
                </p>
              ) : null}
            </div>,
            document.body
          )
        : null}
    </>
  )
}
