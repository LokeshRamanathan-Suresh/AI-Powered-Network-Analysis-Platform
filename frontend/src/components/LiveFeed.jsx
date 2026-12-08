import styles from './LiveFeed.module.css'

const CTX_COLORS = {
  'ctx0': { bg: 'rgba(59,130,246,0.08)',  color: '#3B82F6', border: 'rgba(59,130,246,0.22)' },
  'ctx1': { bg: 'rgba(245,158,11,0.08)',  color: '#D97706', border: 'rgba(245,158,11,0.22)' },
  'ctx2': { bg: 'rgba(139,92,246,0.08)',  color: '#8B5CF6', border: 'rgba(139,92,246,0.22)' },
}

// ── Threat-level badge config ───────────────────────────────────────────────
const TIER_CONFIG = {
  safe:         { label: '✓ Safe',         cls: 'tierSafe'     },
  look_into_it: { label: '● Look Into It', cls: 'tierLook'     },
  blocked:      { label: '■ App Blocklisted', cls: 'tierBlocked'  },
  isolated:     { label: '▲ App Isolated', cls: 'tierIsolated' },
}

// ── Row explanation popover text (truncated) ───────────────────────────────
function TierBadge({ level }) {
  const cfg = TIER_CONFIG[level] || TIER_CONFIG['safe']
  return (
    <span className={`${styles.tierBadge} ${styles[cfg.cls]}`}>
      {cfg.label}
    </span>
  )
}

// ── Expandable explanation cell ────────────────────────────────────────────
function ExplanationCell({ text }) {
  if (!text) return <td className={styles.tdExpl}>—</td>
  const short = text.length > 72 ? text.slice(0, 72) + '…' : text
  return (
    <td className={styles.tdExpl} title={text}>
      {short}
    </td>
  )
}

function Row({ row, idx }) {
  const isAttack = row.isAttack
  return (
    <tr
      id={`row-${row.id}`}
      className={`${styles.tr} ${isAttack ? styles.attackRow : ''} ${
        row.threatLevel === 'isolated' ? styles.isolatedRow : ''
      } fade-in-up`}
      style={{ animationDelay: `${idx * 0.03}s` }}
    >
      <td className={styles.tdMono} style={{ color: 'var(--text-muted)', fontSize: '0.68rem' }}>{row.ts}</td>
      <td className={`${styles.tdMono} ${styles.pktId}`}>{row.id}</td>
      <td>
        <span className={styles.ctxBadge} style={CTX_COLORS[row.ctx.cls]}>
          {row.ctx.device}
        </span>
      </td>
      <td className={styles.tdMono} style={{ color: '#64748B', fontSize: '0.65rem' }}>{row.ip}</td>
      <td>
        <TierBadge level={row.threatLevel || (isAttack ? 'blocked' : 'safe')} />
      </td>
      {row.attackType && (
        <td className={styles.attackType}>{row.attackType}</td>
      )}
      {!row.attackType && <td className={styles.attackType} style={{ color: 'var(--text-muted)' }}>—</td>}
      <ExplanationCell text={row.explanation} />
      {row.confidence && (
        <td className={styles.tdMono} style={{ color: '#8B5CF6', fontSize: '0.65rem', fontWeight: 700 }}>
          {row.confidence}
        </td>
      )}
      {!row.confidence && <td />}
    </tr>
  )
}

export default function LiveFeed({ rows }) {
  return (
    <section className={styles.panel} id="feed">
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.liveDot} />
          <span className={styles.headerTitle}>Sample-Flow Classification Feed</span>
        </div>
        <span className={styles.count}>{rows.length} events</span>
      </div>

      {rows.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>📡</div>
          <div>Click <strong>Start Inspection</strong> to classify the bundled sample flows</div>
          <div className={styles.emptyHint}>Successful API classifications appear here with the returned cluster and dataset label.</div>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Time</th>
                <th>Flow ID</th>
                <th>Cluster</th>
                <th>Source IP</th>
                <th>Threat Level</th>
                <th>Attack Type</th>
                <th>Explanation</th>
                <th>Class Probability</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => <Row key={row.key} row={row} idx={i} />)}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
