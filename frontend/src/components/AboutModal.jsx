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
              ✓ Production-Grade
            </span>
          </div>

          {/* Mission */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '10px', color: 'var(--text-primary)' }}>
              Mission
            </h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
              AI-Powered Network Analysis Platform is a real-time <strong style={{ color: 'var(--text-primary)' }}>Cognitive IoT Intrusion Detection System (NIDS)</strong> that
              leverages context-aware machine learning to protect IoT fleets.
              Unlike traditional firewalls that treat all devices uniformly, AI-Powered Network Analysis Platform understands the
              behavioral fingerprint of each device class — cameras, thermostats, smart locks — and
              applies specialized expert models for unparalleled accuracy.
            </p>
          </div>

          {/* How it works */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '14px', color: 'var(--text-primary)' }}>
              How It Works
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { step: '01', title: 'Traffic Capture', desc: 'Network packets from all IoT devices are captured at the edge in real time' },
                { step: '02', title: 'K-Means Context Routing', desc: 'Unsupervised clustering groups incoming traffic into device-specific contexts (Camera / Thermostat / Smart Lock)' },
                { step: '03', title: 'Expert Model Classification', desc: 'Each context group is evaluated by its dedicated Random Forest specialist (99%+ accuracy)' },
                { step: '04', title: 'Verdict & Firewall Action', desc: 'Malicious IPs are instantly blacklisted; clean traffic passes through with full explainability' },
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
                { label: 'Auth', value: 'Auth0 (Zero-Trust Identity)' },
                { label: 'Explainability', value: 'SHAP Values + Confidence Scoring' },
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

          {/* Performance */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
              Measured Performance (712,311 Packets)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
              {[
                { label: 'Accuracy', val: '99.03%', color: 'var(--blue)' },
                { label: 'Precision', val: '99.77%', color: 'var(--green)' },
                { label: 'Recall', val: '99.23%', color: 'var(--amber)' },
                { label: 'F1-Score', val: '99.50%', color: 'var(--violet)' },
              ].map(({ label, val, color }) => (
                <div key={label} style={{
                  textAlign: 'center', padding: '14px 8px',
                  background: 'var(--bg-surface)', borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)'
                }}>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color, fontFamily: 'var(--font-mono)' }}>{val}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
                </div>
              ))}
            </div>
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
