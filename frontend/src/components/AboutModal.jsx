import { useEffect } from 'react'

export default function AboutModal({ onClose }) {
  // Close on Escape key
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">About AI-Powered Network Analysis Platform</span>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* Badge row */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <span className="tag" style={{ background: 'var(--blue-dim)', color: 'var(--blue)', border: '1px solid var(--border-accent)' }}>
              🤖 AI-Powered
            </span>
            <span className="tag" style={{ background: 'var(--green-dim)', color: 'var(--green)', border: '1px solid rgba(16,185,129,0.2)' }}>
              Research Prototype
            </span>
          </div>

          {/* Mission */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '10px', color: 'var(--text-primary)' }}>
              Mission
            </h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
              AI-Powered Network Analysis Platform is a research prototype for classifying precomputed IoT network-flow feature vectors. It uses a StandardScaler, a K-Means router with three unsupervised clusters, and one Random Forest expert per cluster. It does not capture live packets or enforce operating-system firewall rules.
            </p>
          </div>

          {/* How it works */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '14px', color: 'var(--text-primary)' }}>
              How It Works
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { step: '01', title: 'Feature Input', desc: 'The API receives a vector containing 39 finite numeric network-flow features.' },
                { step: '02', title: 'K-Means Routing', desc: 'The scaler transforms the feature vector and K-Means assigns it to one of three learned clusters.' },
                { step: '03', title: 'Expert Classification', desc: 'The Random Forest expert associated with the predicted cluster returns a dataset class label.' },
                { step: '04', title: 'Result & Application State', desc: 'The API returns a label, class probability, rule-based explanation, and in-memory application status.' },
              ].map(({ step, title, desc }) => (
                <div key={step} style={{
                  display: 'flex', gap: '14px', padding: '14px',
                  background: 'var(--bg-hover)', borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)'
                }}>
                  <span style={{
                    minWidth: '32px', height: '32px', borderRadius: '50%',
                    background: 'var(--blue-dim)', border: '1px solid var(--border-accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 700, color: 'var(--blue)'
                  }}>{step}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '4px' }}>{title}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', lineHeight: 1.5 }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tech Stack */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
              Technology Stack
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {[
                { label: 'ML Framework', value: 'scikit-learn (Random Forest + K-Means)' },
                { label: 'Backend', value: 'FastAPI + Python 3.11' },
                { label: 'Frontend', value: 'React 19 + Vite' },
                { label: 'Dataset', value: 'CIC-IoT-Dataset 2023' },
                { label: 'Auth', value: 'Optional Auth0 integration' },
                { label: 'Explanation', value: 'Rule-based label descriptions' },
              ].map(({ label, value }) => (
                <div key={label} style={{
                  padding: '10px 12px', background: 'var(--bg-surface)',
                  borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)'
                }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '3px' }}>{label}</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Verified project characteristics */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
              Project Characteristics
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {[
                { label: 'Flow Features', val: '39', color: 'var(--blue)' },
                { label: 'Clusters', val: '3', color: 'var(--green)' },
                { label: 'Expert Models', val: '3', color: 'var(--amber)' },
              ].map(({ label, val, color }) => (
                <div key={label} style={{ textAlign: 'center', padding: '14px 8px', background: 'var(--bg-surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color, fontFamily: 'var(--font-mono)' }}>{val}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', textTransform: 'uppercase' }}>{label}</div>
                </div>
              ))}
            </div>
            <p style={{ marginTop: '10px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Cluster IDs are unsupervised and should not be interpreted as camera, thermostat, or smart-lock identities. Model probabilities are not calibrated confidence estimates.
            </p>
          </div>

          <button
            onClick={onClose}
            className="btn btn-primary"
            style={{ alignSelf: 'flex-end', marginTop: '4px' }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
