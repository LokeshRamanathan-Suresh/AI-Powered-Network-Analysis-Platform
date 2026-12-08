import styles from './AlertTicker.module.css'

const TIER_LABELS = {
  look_into_it: '● REVIEW',
  blocked:      '■ APP BLOCKLIST',
  isolated:     '▲ APP ISOLATION',
}

const TIER_COLORS = {
  look_into_it: '#F59E0B',
  blocked:      '#EF4444',
  isolated:     '#8B5CF6',
}

export default function AlertTicker({ alerts }) {
  if (!alerts.length) {
    return (
      <div className={styles.ticker}>
        <div className={styles.label}>
          <span>🛡</span> CLASSIFICATION ALERTS
        </div>
        <div className={styles.track}>
          <span className={styles.noAlerts}>No attack labels predicted in completed sample classifications</span>
        </div>
      </div>
    )
  }

  const tickerText = alerts
    .map(a => {
      const tierLabel = TIER_LABELS[a.threatLevel] || '⚠ ALERT'
      return `${a.ts}  ⬩  ${a.id}  ⬩  ${a.ctx}  ⬩  [${tierLabel}]  ${a.explanation}`
    })
    .join('          ▸          ')

  // Color based on most severe alert
  const mostSevere = alerts.find(a => a.threatLevel === 'isolated')
    || alerts.find(a => a.threatLevel === 'blocked')
    || alerts[0]
  const tickerColor = TIER_COLORS[mostSevere?.threatLevel] || '#EF4444'

  return (
    <div className={styles.ticker} style={{ '--ticker-color': tickerColor }}>
      <div className={styles.label}>
        <span className={styles.blink}>⚠</span> ATTACK-LABEL ALERTS
      </div>
      <div className={styles.track}>
        <div className={styles.text} key={alerts.length}>
          {tickerText}
        </div>
      </div>
    </div>
  )
}
