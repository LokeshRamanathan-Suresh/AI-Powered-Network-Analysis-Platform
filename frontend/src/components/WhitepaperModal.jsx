import { useEffect } from 'react'

const RESEARCH_HIGHLIGHTS = [
  {
    section: 'Abstract',
    content: 'AI-Powered Network Analysis Platform presents a context-aware Intrusion Detection System for IoT environments, combining unsupervised K-Means clustering for device context grouping with dedicated Random Forest classifier experts per device class. The system achieves 99.03% global accuracy on the CIC-IoT-Dataset 2023 benchmark comprising 712,311 network flow records.'
  },
  {
    section: 'Problem Statement',
    content: 'Traditional monolithic IDS models fail to account for the heterogeneous behavioral profiles of IoT device classes. A network camera exhibits fundamentally different flow characteristics (high bandwidth, periodic bursts) versus a smart thermostat (low bandwidth, regular polling) or a smart lock (event-driven, sporadic traffic).'
  },
  {
    section: 'Proposed Architecture',
    content: 'Network packets are first scaled and routed through a K-Means router (k=3) trained on unlabeled behavioral feature vectors. Each cluster corresponds to a device context group. A dedicated Random Forest model (100 estimators) then performs binary classification (benign vs. attack) within that context. This achieves higher recall on minority attack classes compared to global models.'
  },
  {
    section: 'Key Results',
    content: 'CTX-0 (Camera): 99.91% accuracy, 99.98% precision across 548,619 packets. CTX-1 (Thermostat): 93.68% accuracy, 98.20% precision across 101,789 packets. CTX-2 (Smart Lock): 100% accuracy across 61,903 packets. Global system: 99.03% accuracy, 99.77% precision, 99.23% recall, 99.50% F1-Score.'
  },
  {
    section: 'Innovation & IP',
    content: 'The context-routing architecture represents a novel application of mixture-of-experts to network intrusion detection. The approach is distinct from existing works in that device context is inferred purely from behavioral network flow features without requiring device fingerprinting or hardware-level access. Core algorithms are candidates for utility patent filing.'
  },
  {
    section: 'Deployment Model',
    content: 'The system is designed for edge-cloud hybrid deployment. A lightweight network tap (no agent installation required) captures flow statistics at the network layer. The FastAPI inference server processes packets with sub-millisecond model latency. The React dashboard provides real-time fleet visualization and incident response for SOC operators.'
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
              Intelligent Intrusion Detection in IoT with Explainable AI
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
              { label: 'Dataset Size', val: '712,311 packets' },
              { label: 'Global Accuracy', val: '99.03%' },
              { label: 'Device Contexts', val: '3 (Camera · Thermo · Lock)' },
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
            ⚠ This document contains a curated summary for stakeholder review. The full technical paper with methodology,{ " " }
            mathematical proofs, and complete experimental results is available upon request under NDA.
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
