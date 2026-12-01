import styles from './ModelPerformance.module.css'

const GLOBAL = { accuracy: 99.03, precision: 99.77, recall: 99.23, f1: 99.50 }
const CONTEXTS = [
  { id: 0, label: 'CTX-0 · Camera',     color: '#1E3A8A', packets: '548,619', accuracy: 99.91, precision: 99.98, recall: 99.93, f1: 99.96 },
  { id: 1, label: 'CTX-1 · Thermostat', color: '#D97706', packets: '101,789', accuracy: 93.68, precision: 98.20, recall: 94.21, f1: 96.16 },
  { id: 2, label: 'CTX-2 · Smart Lock', color: '#7C3AED', packets: '61,903',  accuracy: 100.0, precision: 100.0, recall: 100.0, f1: 100.0 },
]

function Bar({ value, color }) {
  return (
    <div className={styles.barTrack}>
      <div
        className={styles.barFill}
        style={{ width: `${Math.min(value, 100)}%`, background: color }}
      ></div>
    </div>
  )
}

function StatRow({ label, value, color }) {
  return (
    <div className={styles.statRow}>
      <span className={styles.statLabel}>{label}</span>
      <Bar value={value} color={color} />
      <span className={styles.statValue}>{value.toFixed(2)}%</span>
    </div>
  )
}

export default function ModelPerformance() {
  return (
    <section className={styles.section} id="performance">
      <div className={styles.sectionHeader}>
        <div className={styles.sectionLeft}>
          <span className={styles.tag}>Model Performance</span>
          <h2 className={styles.title}>Evaluation Results</h2>
          <div className={styles.titleSub}>712,311 packets tested across 3 device context groups</div>
        </div>
        <span className={styles.badge}>✓ Production Ready</span>
      </div>

      <div className={styles.grid}>
        {/* Global */}
        <div className={`${styles.card} ${styles.globalCard}`} style={{ '--card-accent': '#1E3A8A' }}>
          <div className={styles.cardHeader}>
            <span className={styles.cardDot} style={{ background: '#1E3A8A' }}></span>
            Global System
          </div>
          <div className={styles.bigStat}>
            <span className={styles.bigVal} style={{ color: '#1E3A8A' }}>99.03%</span>
            <span className={styles.bigLabel}>Accuracy</span>
          </div>
          <StatRow label="Precision" value={GLOBAL.precision} color="#1E3A8A" />
          <StatRow label="Recall"    value={GLOBAL.recall}    color="#1E3A8A" />
          <StatRow label="F1-Score"  value={GLOBAL.f1}        color="#1E3A8A" />
        </div>

        {/* Per-context cards */}
        {CONTEXTS.map(ctx => (
          <div className={styles.card} key={ctx.id} style={{ '--card-accent': ctx.color }}>
            <div className={styles.cardHeader}>
              <span className={styles.cardDot} style={{ background: ctx.color }}></span>
              {ctx.label}
            </div>
            <div className={styles.pktCount}>{ctx.packets} packets</div>
            <div className={styles.bigStat}>
              <span className={styles.bigVal} style={{ color: ctx.color }}>{ctx.accuracy.toFixed(2)}%</span>
              <span className={styles.bigLabel}>Accuracy</span>
            </div>
            <StatRow label="Precision" value={ctx.precision} color={ctx.color} />
            <StatRow label="Recall"    value={ctx.recall}    color={ctx.color} />
            <StatRow label="F1-Score"  value={ctx.f1}        color={ctx.color} />
          </div>
        ))}
      </div>
    </section>
  )
}
