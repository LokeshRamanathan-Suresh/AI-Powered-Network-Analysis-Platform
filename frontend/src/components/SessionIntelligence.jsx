import { useMemo } from 'react'
import styles from './SessionIntelligence.module.css'

// ── Uptime formatter ─────────────────────────────────────────────────────────
function formatUptime(start) {
  if (!start) return '—'
  const s = Math.floor((Date.now() - start) / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}h ${m}m ${sec}s`
  if (m > 0) return `${m}m ${sec}s`
  return `${sec}s`
}

// ── Donut ring SVG (pure CSS-like, no chart lib) ──────────────────────────
function MiniRing({ value, color, size = 56 }) {
  const radius = 22
  const circ   = 2 * Math.PI * radius
  const offset = circ - (value / 100) * circ
  return (
    <svg width={size} height={size} viewBox="0 0 56 56">
      <circle cx="28" cy="28" r={radius} fill="none" stroke="var(--border)" strokeWidth="5" />
      <circle
        cx="28" cy="28" r={radius} fill="none"
        stroke={color} strokeWidth="5"
        strokeDasharray={`${circ} ${circ}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 28 28)"
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
      <text x="28" y="32" textAnchor="middle" fontSize="10" fontWeight="700" fill={color} fontFamily="JetBrains Mono, monospace">
        {Math.round(value)}%
      </text>
    </svg>
  )
}

// ── Horizontal progress bar ───────────────────────────────────────────────
function ProgressBar({ value, max, color }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div className={styles.progressTrack}>
      <div className={styles.progressFill} style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

// ── KPI stat tile ─────────────────────────────────────────────────────────
function KpiTile({ label, value, sub, color }) {
  return (
    <div className={styles.kpiTile}>
      <div className={styles.kpiValue} style={{ color }}>{value}</div>
      <div className={styles.kpiLabel}>{label}</div>
      {sub && <div className={styles.kpiSub}>{sub}</div>}
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────────────────────
export default function SessionIntelligence({ metrics, attackTypes, sessionStart, apiOnline }) {
  const { total = 0, attacks = 0, safe = 0, look = 0, blocked = 0, isolated = 0 } = metrics

  // Detection rate
  const detectionRate  = total > 0 ? (attacks / total * 100) : 0
  const safeRate       = total > 0 ? (safe    / total * 100) : 0
  const blockedRate    = attacks > 0 ? (blocked  / attacks * 100) : 0
  const isolatedRate   = attacks > 0 ? (isolated / attacks * 100) : 0
  const lookRate       = attacks > 0 ? (look     / attacks * 100) : 0

  // Top attack types sorted
  const topAttacks = useMemo(() => {
    return Object.entries(attackTypes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
  }, [attackTypes])

  const maxAttack = topAttacks.length > 0 ? topAttacks[0][1] : 1

  const ATTACK_COLORS = ['#EF4444', '#F59E0B', '#8B5CF6', '#3B82F6', '#10B981']

  // Session uptime - force re-render every second
  const uptime = formatUptime(sessionStart)

  return (
    <section className={styles.section} id="session-intelligence">
      {/* Header */}
      <div className={styles.sectionHeader}>
        <div className={styles.headerLeft}>
          <span className={styles.sectionTag}>Session Intelligence</span>
          <h2 className={styles.sectionTitle}>Live Threat Analytics</h2>
          <p className={styles.sectionSub}>
            Real-time metrics computed from active inspection session
          </p>
        </div>
        <div className={styles.headerRight}>
          <div className={`${styles.statusPill} ${apiOnline ? styles.statusOnline : styles.statusOffline}`}>
            <span className={styles.statusDot} />
            {apiOnline ? 'Engine Online' : 'Simulation Mode'}
          </div>
        </div>
      </div>

      <div className={styles.body}>
        {/* ── Left: KPI tiles ── */}
        <div className={styles.kpiGrid}>
          <KpiTile
            label="Packets Inspected"
            value={total.toLocaleString()}
            color="#3B82F6"
            sub="total network events"
          />
          <KpiTile
            label="Threats Detected"
            value={attacks.toLocaleString()}
            color="#EF4444"
            sub={`${detectionRate.toFixed(1)}% detection rate`}
          />
          <KpiTile
            label="Safe Cleared"
            value={safe.toLocaleString()}
            color="#10B981"
            sub={`${safeRate.toFixed(1)}% pass rate`}
          />
          <KpiTile
            label="Session Uptime"
            value={sessionStart ? uptime : '—'}
            color="#8B5CF6"
            sub={sessionStart ? 'monitoring active' : 'not started'}
          />
        </div>

        {/* ── Center: Threat tier rings ── */}
        <div className={styles.tierPanel}>
          <div className={styles.tierPanelTitle}>Threat Response Breakdown</div>
          <div className={styles.tierRings}>
            <div className={styles.ringItem}>
              <MiniRing value={lookRate}     color="#F59E0B" />
              <div className={styles.ringLabel} style={{ color: '#F59E0B' }}>Look Into It</div>
              <div className={styles.ringCount}>{look.toLocaleString()}</div>
              <div className={styles.ringDesc}>Flagged for review — low-severity anomaly</div>
            </div>
            <div className={styles.ringItem}>
              <MiniRing value={blockedRate}  color="#EF4444" />
              <div className={styles.ringLabel} style={{ color: '#EF4444' }}>Blocked</div>
              <div className={styles.ringCount}>{blocked.toLocaleString()}</div>
              <div className={styles.ringDesc}>Firewall rule enforced — connection dropped</div>
            </div>
            <div className={styles.ringItem}>
              <MiniRing value={isolatedRate} color="#8B5CF6" />
              <div className={styles.ringLabel} style={{ color: '#8B5CF6' }}>Isolated</div>
              <div className={styles.ringCount}>{isolated.toLocaleString()}</div>
              <div className={styles.ringDesc}>Device quarantined — critical threat level</div>
            </div>
          </div>

          {/* Tier legend bar */}
          <div className={styles.tierBarSection}>
            <div className={styles.tierBarLabel}>Attack severity distribution</div>
            <div className={styles.tierBar}>
              {lookRate     > 0 && <div style={{ width: `${lookRate}%`,     background: '#F59E0B', height: '100%', borderRadius: '2px' }} />}
              {blockedRate  > 0 && <div style={{ width: `${blockedRate}%`,  background: '#EF4444', height: '100%', borderRadius: '2px' }} />}
              {isolatedRate > 0 && <div style={{ width: `${isolatedRate}%`, background: '#8B5CF6', height: '100%', borderRadius: '2px' }} />}
              {attacks === 0    && <div style={{ width: '100%', background: 'var(--border)', height: '100%', borderRadius: '2px' }} />}
            </div>
          </div>
        </div>

        {/* ── Right: Attack type leaderboard ── */}
        <div className={styles.attackPanel}>
          <div className={styles.attackPanelTitle}>Attack Type Frequency</div>
          {topAttacks.length === 0 ? (
            <div className={styles.noAttacks}>
              <span className={styles.noAttacksIcon}>🛡</span>
              <div>No threats detected yet</div>
              <div className={styles.noAttacksSub}>Start inspection to collect threat intelligence</div>
            </div>
          ) : (
            <div className={styles.attackList}>
              {topAttacks.map(([type, count], i) => (
                <div key={type} className={styles.attackRow}>
                  <div className={styles.attackRank} style={{ color: ATTACK_COLORS[i] }}>
                    #{i + 1}
                  </div>
                  <div className={styles.attackInfo}>
                    <div className={styles.attackName}>{type}</div>
                    <ProgressBar value={count} max={maxAttack} color={ATTACK_COLORS[i]} />
                  </div>
                  <div className={styles.attackCount} style={{ color: ATTACK_COLORS[i] }}>
                    {count}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom: Threat category explanation cards ── */}
      <div className={styles.categoryCards}>
        <div className={`${styles.catCard} ${styles.catLook}`}>
          <div className={styles.catIcon}>●</div>
          <div className={styles.catContent}>
            <div className={styles.catTitle}>Look Into It</div>
            <div className={styles.catDesc}>
              Low-confidence anomaly detected. Traffic is flagged for human analyst review. Device remains operational but is placed under enhanced monitoring. Confidence threshold: 65–78%.
            </div>
          </div>
          <div className={styles.catCount}>{look.toLocaleString()}</div>
        </div>
        <div className={`${styles.catCard} ${styles.catBlocked}`}>
          <div className={styles.catIcon}>■</div>
          <div className={styles.catContent}>
            <div className={styles.catTitle}>Blocked</div>
            <div className={styles.catDesc}>
              High-confidence malicious signature confirmed. IP is blacklisted and all traffic is immediately dropped at the firewall. Device connectivity to attacker is severed. Confidence threshold: 78–92%.
            </div>
          </div>
          <div className={styles.catCount}>{blocked.toLocaleString()}</div>
        </div>
        <div className={`${styles.catCard} ${styles.catIsolated}`}>
          <div className={styles.catIcon}>▲</div>
          <div className={styles.catContent}>
            <div className={styles.catTitle}>Isolated</div>
            <div className={styles.catDesc}>
              Critical threat level. Device is removed from the network segment entirely. All inbound and outbound connections are severed pending incident response. Confidence threshold: ≥92%.
            </div>
          </div>
          <div className={styles.catCount}>{isolated.toLocaleString()}</div>
        </div>
      </div>
    </section>
  )
}
