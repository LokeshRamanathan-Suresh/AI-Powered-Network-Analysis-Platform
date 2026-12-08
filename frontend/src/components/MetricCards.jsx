import styles from './MetricCards.module.css'

// ── Tier Breakdown Bar ──────────────────────────────────────────────────────
function TierBar({ look, blocked, isolated, total }) {
  const safeW     = total > 0 ? ((total - look - blocked - isolated) / total * 100) : 0
  const lookW     = total > 0 ? (look     / total * 100) : 0
  const blockedW  = total > 0 ? (blocked  / total * 100) : 0
  const isolatedW = total > 0 ? (isolated / total * 100) : 0

  return (
    <div className={styles.tierBarWrap} title="Threat level breakdown">
      <div className={styles.tierBar}>
        {safeW     > 0 && <div className={styles.tierSafe}     style={{ width: `${safeW}%` }} />}
        {lookW     > 0 && <div className={styles.tierLook}     style={{ width: `${lookW}%` }} />}
        {blockedW  > 0 && <div className={styles.tierBlocked}  style={{ width: `${blockedW}%` }} />}
        {isolatedW > 0 && <div className={styles.tierIsolated} style={{ width: `${isolatedW}%` }} />}
      </div>
      <div className={styles.tierLegend}>
        <span className={`${styles.legendDot} ${styles.dotSafe}`}    />Safe
        <span className={`${styles.legendDot} ${styles.dotLook}`}    />Review
        <span className={`${styles.legendDot} ${styles.dotBlocked}`} />Blocked
        <span className={`${styles.legendDot} ${styles.dotIso}`}     />Isolated
      </div>
    </div>
  )
}

// ── Single Metric Card ──────────────────────────────────────────────────────
function Card({ id, label, value, color, iconBg, icon, sub, badge, badgeClass }) {
  return (
    <div className={styles.card} id={id} style={{ '--accent': color }}>
      <div className={styles.topRow}>
        <div className={styles.icon} style={{ background: iconBg }}>{icon}</div>
        {badge && <span className={`${styles.badge} ${styles[badgeClass] || ''}`}>{badge}</span>}
      </div>
      <div className={styles.label}>{label}</div>
      <div className={styles.value} style={{ color }}>{value}</div>
      {sub && <div className={styles.sub}>{sub}</div>}
    </div>
  )
}

// ── Threat Tier Card ────────────────────────────────────────────────────────
function TierCard({ metrics }) {
  const { look = 0, blocked = 0, isolated = 0, total = 0 } = metrics
  return (
    <div className={`${styles.card} ${styles.tierCard}`} id="metric-tiers">
      <div className={styles.tierHeader}>
        <span className={styles.tierTitle}>Application Status Classification</span>
        <span className={styles.tierTotal}>{(look + blocked + isolated).toLocaleString()} review/action statuses</span>
      </div>

      <div className={styles.tierRows}>
        <div className={styles.tierRow}>
          <span className={`${styles.tierPill} ${styles.pillLook}`}>● Look Into It</span>
          <span className={styles.tierCount}>{look.toLocaleString()}</span>
        </div>
        <div className={styles.tierRow}>
          <span className={`${styles.tierPill} ${styles.pillBlocked}`}>■ App Blocklisted</span>
          <span className={styles.tierCount}>{blocked.toLocaleString()}</span>
        </div>
        <div className={styles.tierRow}>
          <span className={`${styles.tierPill} ${styles.pillIsolated}`}>▲ App Isolated</span>
          <span className={styles.tierCount}>{isolated.toLocaleString()}</span>
        </div>
      </div>

      <TierBar
        look={look} blocked={blocked} isolated={isolated}
        total={total}
      />
    </div>
  )
}

// ── Export ──────────────────────────────────────────────────────────────────
export default function MetricCards({ metrics }) {
  const { total = 0, attacks = 0, safe = 0 } = metrics
  const attackRate = total > 0 ? ((attacks / total) * 100).toFixed(1) : '-'
  const safeRate   = total > 0 ? ((safe    / total) * 100).toFixed(1) : '-'

  return (
    <div className={styles.grid}>
      <Card
        id="metric-total"
        label="Flows Classified"
        value={total.toLocaleString()}
        color="#3B82F6"
        iconBg="rgba(59,130,246,0.10)"
        icon="📡"
        sub="Successful API classifications"
        badge={total > 0 ? 'Active' : 'Idle'}
        badgeClass={total > 0 ? 'badgeLive' : 'badgeIdle'}
      />
      <Card
        id="metric-attacks"
        label="Attack Labels Predicted"
        value={attacks.toLocaleString()}
        color="#EF4444"
        iconBg="rgba(239,68,68,0.10)"
        icon="⚠"
        sub={total > 0 ? `${attackRate}% of all flows`: "No classifications yet"}
        badge={attacks > 0 ? `${attackRate}%` : '—'}
        badgeClass="badgeThreat"
      />
      <Card
        id="metric-safe"
        label="Benign Predictions"
        value={safe.toLocaleString()}
        color="#10B981"
        iconBg="rgba(16,185,129,0.10)"
        icon="✓"
        sub={total > 0 ? `${safeRate}% classified as benign`: "No classification yet"}
        badge={total > 0 ? `${safeRate}%`: "-"}
        badgeClass="badgeSafe"
      />
      <TierCard metrics={metrics} />
    </div>
  )
}
