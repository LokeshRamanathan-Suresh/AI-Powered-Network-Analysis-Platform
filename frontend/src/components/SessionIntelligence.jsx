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
export default function SessionIntelligence({ metrics, attackTypes, sessionStart, apiOnline, inferenceMode }) {
  const { total = 0, attacks = 0, safe = 0, look = 0, blocked = 0, isolated = 0 } = metrics

  // Detection rate
  const detectionRate  = total > 0 ? (attacks / total * 100) : 0
  const safeRate       = total > 0 ? (safe / total * 100) : 0
  const tierTotal      = look + blocked + isolated
  const lookRate       = tierTotal > 0 ? (look / tierTotal * 100) : 0
  const blockedRate    = tierTotal > 0 ? (blocked / tierTotal * 100) : 0
  const isolatedRate   = tierTotal > 0 ? (isolated / tierTotal * 100) : 0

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
          <h2 className={styles.sectionTitle}>Session Classification Analytics</h2>
          <p className={styles.sectionSub}>
            Session totals from successful API classifications
          </p>
        </div>
        <div className={styles.headerRight}>
          <div className={`${styles.statusPill} ${apiOnline ? styles.statusOnline : styles.statusOffline}`}>
            <span className={styles.statusDot} />
            {!apiOnline ? 'API Offline' : inferenceMode === 'model' ? 'Model Inference' : 'Simulation Mode'}
          </div>
        </div>
      </div>

      <div className={styles.body}>
        {/* ── Left: KPI tiles ── */}
        <div className={styles.kpiGrid}>
          <KpiTile
            label="Flows Classified"
            value={total.toLocaleString()}
            color="#3B82F6"
            sub="total network events"
          />
          <KpiTile
            label="Attack Labels Predicted"
            value={attacks.toLocaleString()}
            color="#EF4444"
            sub={`${detectionRate.toFixed(1)}% of classified flows`}
          />
          <KpiTile
            label="Benign Predictions"
            value={safe.toLocaleString()}
            color="#10B981"
            sub={`${safeRate.toFixed(1)}% classified as benign`}
          />
          <KpiTile
            label="Inspection Duration"
            value={sessionStart ? uptime : '—'}
            color="#8B5CF6"
            sub={sessionStart ? 'sample inspection active' : 'not started'}
          />
        </div>

        {/* ── Center: Threat tier rings ── */}
        <div className={styles.tierPanel}>
          <div className={styles.tierPanelTitle}>Application Status Breakdown</div>
          <div className={styles.tierRings}>
            <div className={styles.ringItem}>
              <MiniRing value={lookRate}     color="#F59E0B" />
              <div className={styles.ringLabel} style={{ color: '#F59E0B' }}>Look Into It</div>
              <div className={styles.ringCount}>{look.toLocaleString()}</div>
              <div className={styles.ringDesc}>Recorded for application-level review</div>
            </div>
            <div className={styles.ringItem}>
              <MiniRing value={blockedRate}  color="#EF4444" />
              <div className={styles.ringLabel} style={{ color: '#EF4444' }}>Blocked</div>
              <div className={styles.ringCount}>{blocked.toLocaleString()}</div>
              <div className={styles.ringDesc}>Source added to the in-memory application blocklist</div>
            </div>
            <div className={styles.ringItem}>
              <MiniRing value={isolatedRate} color="#8B5CF6" />
              <div className={styles.ringLabel} style={{ color: '#8B5CF6' }}>Isolated</div>
              <div className={styles.ringCount}>{isolated.toLocaleString()}</div>
              <div className={styles.ringDesc}>Source added to the in-memory application isolation list</div>
            </div>
          </div>

          {/* Tier legend bar */}
          <div className={styles.tierBarSection}>
            <div className={styles.tierBarLabel}>Application status distribution</div>
            <div className={styles.tierBar}>
              {lookRate     > 0 && <div style={{ width: `${lookRate}%`,     background: '#F59E0B', height: '100%', borderRadius: '2px' }} />}
              {blockedRate  > 0 && <div style={{ width: `${blockedRate}%`,  background: '#EF4444', height: '100%', borderRadius: '2px' }} />}
              {isolatedRate > 0 && <div style={{ width: `${isolatedRate}%`, background: '#8B5CF6', height: '100%', borderRadius: '2px' }} />}
              {tierTotal === 0 && <div style={{ width: '100%', background: 'var(--border)', height: '100%', borderRadius: '2px' }} />}
            </div>
          </div>
        </div>

        {/* ── Right: Attack type leaderboard ── */}
        <div className={styles.attackPanel}>
          <div className={styles.attackPanelTitle}>Predicted Attack-Label Frequency</div>
          {topAttacks.length === 0 ? (
            <div className={styles.noAttacks}>
              <span className={styles.noAttacksIcon}>🛡</span>
              <div>No attack labels returned yet</div>
              <div className={styles.noAttacksSub}>Start inspection to process the bundled feature sample</div>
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
              The model result is recorded for review. This is an application status and does not enable external monitoring or network enforcement.
            </div>
          </div>
          <div className={styles.catCount}>{look.toLocaleString()}</div>
        </div>
        <div className={`${styles.catCard} ${styles.catBlocked}`}>
          <div className={styles.catIcon}>■</div>
          <div className={styles.catContent}>
            <div className={styles.catTitle}>Blocked</div>
            <div className={styles.catDesc}>
              The model probability crossed the prototype block threshold. The source IP is recorded in an in-memory application blocklist; no external firewall rule is changed.
            </div>
          </div>
          <div className={styles.catCount}>{blocked.toLocaleString()}</div>
        </div>
        <div className={`${styles.catCard} ${styles.catIsolated}`}>
          <div className={styles.catIcon}>▲</div>
          <div className={styles.catContent}>
            <div className={styles.catTitle}>Isolated</div>
            <div className={styles.catDesc}>
              The model probability crossed the prototype isolation threshold. The source IP is recorded in an in-memory isolation set; network traffic is not physically disconnected.
            </div>
          </div>
          <div className={styles.catCount}>{isolated.toLocaleString()}</div>
        </div>
      </div>
    </section>
  )
}
