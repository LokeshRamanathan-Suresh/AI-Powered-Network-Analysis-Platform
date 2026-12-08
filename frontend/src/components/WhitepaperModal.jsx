import { useEffect } from 'react'

const RESEARCH_HIGHLIGHTS = [
  {
    section: 'Abstract',
    content: 'This project is a research prototype for classifying precomputed IoT network-flow feature vectors. It combines feature scaling, unsupervised K-Means routing, and three context-specific Random Forest classifiers. The repository includes a 10,000-row demonstration sample; performance must be evaluated on the selected dataset and split.'
  },
  {
    section: 'Problem Statement',
    content: 'IoT network flows can have heterogeneous numerical characteristics. This project explores whether grouping flow vectors into unsupervised clusters and training a Random Forest expert for each cluster is useful compared with a single global Random Forest baseline.'
  },
  {
    section: 'Proposed Architecture',
    content: 'The API accepts 39 finite numeric features. A StandardScaler transforms the vector, a K-Means model assigns a cluster ID, and the corresponding Random Forest expert predicts a dataset label. Cluster IDs are learned from features and are not verified device-type identities.'
  },
  {
    section: 'Evaluation',
    content: 'Run the included training and evaluation scripts to calculate accuracy, precision, recall, F1-score, and confusion matrices on a deterministic holdout split. The repository does not claim a fixed accuracy or latency guarantee. Compare the context-aware pipeline with the global baseline before drawing conclusions.'
  },
  {
    section: 'Explanations and Application State',
    content: 'The API returns the predicted dataset label, Random Forest class vote fraction, cluster ID, and a rule-based explanation. SHAP is not used in the API inference path. Block and isolation states are stored in memory by the application and do not modify an operating-system firewall or network configuration.'
  },
  {
    section: 'Scope and Limitations',
    content: 'The dashboard replays a bundled CSV sample. The application does not capture packets from a physical network interface, perform live flow extraction, enforce VLAN isolation, or provide a production firewall. When trained artifacts are absent, the API exposes a clearly marked randomized simulation mode.'
  },
]

export default function WhitepaperModal({ onClose }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-title">Technical Whitepaper</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Context-Aware IoT Network-Flow Classification
            </div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Header metrics */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px',
            padding: '16px', background: 'var(--bg-hover)', borderRadius: 'var(--radius)',
            border: '1px solid var(--border)'
          }}>
            {[
              { label: 'Bundled Sample', val: '10,000 rows' },
              { label: 'Input Features', val: '39 numeric' },
              { label: 'Unsupervised Clusters', val: '3' },
            ].map(({ label, val }) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--blue)' }}>{val}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Sections */}
          {RESEARCH_HIGHLIGHTS.map(({ section, content }) => (
            <div key={section} style={{
              padding: '16px 18px',
              background: 'var(--bg-surface)',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border)',
            }}>
              <div style={{
                fontSize: '0.72rem', fontWeight: 700, color: 'var(--blue)',
                textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '8px'
              }}>
                {section}
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                {content}
              </p>
            </div>
          ))}

          {/* Footer disclaimer */}
          <div style={{
            padding: '14px', background: 'var(--amber-dim)',
            borderRadius: 'var(--radius-sm)', border: '1px solid rgba(245,158,11,0.2)',
            fontSize: '0.82rem', color: 'var(--amber)'
          }}>
            This on-screen summary complements the repository README, source code, and reproducible evaluation scripts. Interpret results in the context of the dataset, holdout split, and documented limitations.
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button onClick={onClose} className="btn btn-secondary">Close</button>
            <button
              className="btn btn-primary"
              onClick={() => { window.print(); }}
            >
              🖨 Print / Save PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
