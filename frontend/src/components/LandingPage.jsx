import { useState, useEffect } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import AboutModal from './AboutModal'
import LoginModal from './LoginModal'
import styles from './LandingPage.module.css'

function useOptionalAuth0() {
  try {
    return useAuth0()
  } catch {
    return { loginWithRedirect: null, isAuthenticated: false, user: null, isLoading: false }
  }
}

const STATS = [
  { value: '99.03%', label: 'Detection Accuracy', sub: 'Across 712K+ packets' },
  { value: '<1ms',   label: 'Inference Latency',  sub: 'Real-time classification' },
  { value: '3',      label: 'Expert Models',       sub: 'Context-aware routing' },
  { value: '100%',   label: 'Agentless',           sub: 'No endpoint install' },
]

const FEATURES = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    ),
    label: 'DETECTION',
    title: 'Context-Aware Routing',
    body: "Traffic is dynamically routed via K-Means to specialized expert models. A camera's traffic is never evaluated by the thermostat model — ensuring pinpoint accuracy.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
      </svg>
    ),
    label: 'PERFORMANCE',
    title: 'Sub-Millisecond Latency',
    body: 'Our optimized Random Forest pipeline evaluates packets and issues verdicts in under 1ms — no degradation to your production network traffic.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35M11 8v6M8 11h6"/>
      </svg>
    ),
    label: 'TRANSPARENCY',
    title: 'Explainable AI Verdicts',
    body: 'Every blocked connection includes a SHAP-powered, human-readable explanation so your SOC team understands exactly why a packet was flagged.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>
      </svg>
    ),
    label: 'ARCHITECTURE',
    title: 'Agentless by Design',
    body: 'Deep packet inspection at the network layer means zero performance impact and zero installation required on any of your edge devices.',
  },
]

const HOW_IT_WORKS = [
  { step: '01', title: 'Capture', desc: 'Network flows are captured passively at the gateway — no agents, no endpoint changes.' },
  { step: '02', title: 'Classify', desc: 'K-Means clustering routes each packet to the correct device-specific expert model.' },
  { step: '03', title: 'Verdict', desc: 'Random Forest classifies the packet in <1ms and issues a block, allow, or review verdict.' },
  { step: '04', title: 'Explain', desc: 'SHAP values generate a transparent, human-readable explanation for every decision made.' },
]

export default function LandingPage({ onEnterDashboard, authConfigured }) {
  const { loginWithRedirect, isAuthenticated, user } = useOptionalAuth0()
  const [showAbout, setShowAbout] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [formData, setFormData] = useState({ name: '', email: '', company: '' })
  const [formSubmitted, setFormSubmitted] = useState(false)
  const [demoNotice, setDemoNotice] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (isAuthenticated && user) {
      const t = setTimeout(() => onEnterDashboard(), 500)
      return () => clearTimeout(t)
    }
  }, [isAuthenticated, user, onEnterDashboard])

  const handleLogin = () => {
    setShowLogin(true)
  }

  const handleFormSubmit = (e) => {
    e.preventDefault()
    if (!formData.email) return
    setFormSubmitted(true)
    if (!authConfigured || !loginWithRedirect) {
      setTimeout(() => { onEnterDashboard() }, 2000)
      return
    }
    loginWithRedirect({
      authorizationParams: { screen_hint: 'signup', login_hint: formData.email },
    })
  }

  return (
    <>
      <div className={styles.page}>

        {/* ── NAVBAR ── */}
        <nav className={`${styles.nav} ${scrolled ? styles.navScrolled : ''}`}>
          <div className={styles.logo} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <svg className={styles.logoMark} viewBox="0 0 44 44" fill="none">
              <polygon points="22,3 41,13 41,31 22,41 3,31 3,13" fill="rgba(99,102,241,0.15)" stroke="#6366f1" strokeWidth="1.5"/>
              <polygon points="22,10 34,17 34,27 22,34 10,27 10,17" fill="rgba(99,102,241,0.08)" stroke="#818cf8" strokeWidth="1"/>
              <circle cx="22" cy="22" r="3" fill="#6366f1"/>
            </svg>
            <div className={styles.logoName}>
              AI-Powered Network Analysis Platform
            </div>
          </div>

          <ul className={styles.navLinks}>
            <li><a href="#platform" className={styles.navLink}>Platform</a></li>
            <li><a href="#how-it-works" className={styles.navLink}>How It Works</a></li>
            <li><a href="#metrics" className={styles.navLink}>Metrics</a></li>
            <li><button className={styles.navLinkBtn} onClick={() => setShowAbout(true)}>About</button></li>
          </ul>

          <div className={styles.navRight}>
            <button className={`${styles.navBtn} ${styles.navBtnGhost}`} onClick={() => handleLogin('login')}>
              Sign In
            </button>
            <button
              className={`${styles.navBtn} ${styles.navBtnPrimary}`}
              onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Request Access
            </button>
          </div>
        </nav>

        {demoNotice && (
          <div className={styles.demoNotice}>
            <span className={styles.demoIcon}>⚡</span>
            Demo Mode Active — Redirecting to Dashboard…
          </div>
        )}

        {/* ── HERO ── */}
        <section className={styles.hero}>
          <div className={styles.heroNoise} />
          <div className={styles.heroGlow} />
          <div className={styles.heroGlow2} />

          <div className={styles.heroBadge}>
            <span className={styles.heroBadgeDot} />
            Live Threat Intelligence Platform
          </div>

          <h1 className={styles.heroTitle}>
            Intelligent Network Security<br />
            <span className={styles.heroGradText}>for the Connected World.</span>
          </h1>

          <p className={styles.heroSub}>
            AI-Powered Network Analysis Platform protects IoT fleets with context-aware machine learning —
            detecting intrusions at the packet level with sub-millisecond precision and full explainability.
          </p>

          <div className={styles.heroCtas}>
            <button className={styles.ctaPrimary} onClick={() => handleLogin('signup')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
              </svg>
              Start Free Trial
            </button>
            <button className={styles.ctaSecondary} onClick={onEnterDashboard}>
              View Live Dashboard →
            </button>
          </div>

          <div className={styles.trustRow}>
            <div className={styles.trustLogos}>
              {[
                { label: '99.03% Accuracy', sub: 'Validated on CIC-IoT 2023 Dataset' },
                { label: 'Open Architecture', sub: 'Agentless · No Vendor Lock-in' },
              ].map(({ label, sub }) => (
                <div key={label} className={styles.trustChip}>
                  <span className={styles.trustChipLabel}>{label}</span>
                  <span className={styles.trustChipSub}>{sub}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── STATS BAR ── */}
        <section className={styles.statsBar} id="metrics">
          {STATS.map(({ value, label, sub }) => (
            <div key={label} className={styles.statItem}>
              <div className={styles.statValue}>{value}</div>
              <div className={styles.statLabel}>{label}</div>
              <div className={styles.statSub}>{sub}</div>
            </div>
          ))}
        </section>

        {/* ── PLATFORM FEATURES ── */}
        <section className={styles.section} id="platform">
          <div className={styles.sectionInner}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionLabel}>Our Platform Advantage</div>
              <h2 className={styles.sectionTitle}>AI-powered defense.<br />Zero compromise.</h2>
              <p className={styles.sectionSub}>
                Legacy firewalls fail to understand IoT device contexts. AI-Powered Network Analysis Platform routes every packet
                to a device-specific expert model — delivering unmatched accuracy with zero agent overhead.
              </p>
            </div>

            <div className={styles.featuresGrid}>
              {FEATURES.map(({ icon, label, title, body }) => (
                <div key={title} className={styles.featureCard}>
                  <div className={styles.featureIconWrap}>{icon}</div>
                  <div className={styles.featureLabel}>{label}</div>
                  <h3 className={styles.featureTitle}>{title}</h3>
                  <p className={styles.featureBody}>{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS ── */}
        <section className={styles.howSection} id="how-it-works">
          <div className={styles.sectionInner}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionLabel}>Workflow</div>
              <h2 className={styles.sectionTitle}>From packet to verdict in&nbsp;&lt;1ms.</h2>
            </div>
            <div className={styles.stepsRow}>
              {HOW_IT_WORKS.map(({ step, title, desc }, i) => (
                <div key={step} className={styles.stepCard}>
                  <div className={styles.stepNum}>{step}</div>
                  <h3 className={styles.stepTitle}>{title}</h3>
                  <p className={styles.stepDesc}>{desc}</p>
                  {i < HOW_IT_WORKS.length - 1 && <div className={styles.stepArrow}>→</div>}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SECURITY PILLARS ── */}
        <section className={styles.pillarsSection}>
          <div className={styles.sectionInner}>
            <div className={styles.pillarsGrid}>
              <div className={styles.pillarLeft}>
                <div className={styles.sectionLabel}>Security Model</div>
                <h2 className={styles.sectionTitle}>Built for SOC teams.<br />Trusted by security pros.</h2>
                <p className={styles.sectionSub}>
                  AI-Powered Network Analysis Platform integrates with your existing SIEM, generates audit-ready logs, and provides
                  explainable verdicts your compliance team will love.
                </p>
                <ul className={styles.pillarList}>
                  {['SOC 2 Type II Ready', 'SIEM Integration via Webhooks', 'Role-Based Access Control', 'Full Audit Trail & Export', 'SHAP Explainability Reports'].map(item => (
                    <li key={item} className={styles.pillarItem}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={styles.pillarRight}>
                <div className={styles.terminalWindow}>
                  <div className={styles.terminalBar}>
                    <span className={styles.dot} style={{background:'#ff5f57'}}/>
                    <span className={styles.dot} style={{background:'#ffbd2e'}}/>
                    <span className={styles.dot} style={{background:'#28c840'}}/>
                    <span className={styles.terminalTitle}>netguard-ai · live verdict</span>
                  </div>
                  <div className={styles.terminalBody}>
                    <div className={styles.termLine}><span className={styles.termPrompt}>$</span> <span className={styles.termCmd}>netguard inspect --packet PKT-1247</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>source_ip</span>   <span className={styles.termVal}>192.168.4.22</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>device_ctx</span>  <span className={styles.termVal}>CTX-0 · IP Camera</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>model</span>       <span className={styles.termVal}>RandomForest_CTX0_v2.1</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>latency</span>     <span className={styles.termVal}>0.47ms</span></div>
                    <div className={styles.termLine}>&nbsp;</div>
                    <div className={`${styles.termLine} ${styles.termAlert}`}>
                      ⚠  VERDICT: ATTACK DETECTED
                    </div>
                    <div className={styles.termLine}><span className={styles.termKey}>confidence</span>  <span className={styles.termHighlight}>97.3%</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>mitigation</span>  <span className={styles.termRed}>BLOCKED · IP Isolated</span></div>
                    <div className={styles.termLine}>&nbsp;</div>
                    <div className={styles.termLine}><span className={styles.termMuted}># Top SHAP features driving this verdict:</span></div>
                    <div className={styles.termLine}><span className={styles.termMuted}>  flow_duration ▲  packet_rate ▲  port_anomaly ▲</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── CONTACT / CTA ── */}
        <section className={styles.ctaSection} id="contact">
          <div className={styles.ctaGlow} />
          <div className={styles.sectionInner}>
            <div className={styles.sectionLabel}>Get Started</div>
            <h2 className={styles.ctaTitle}>Ready to secure your network?</h2>
            <p className={styles.ctaSub}>
              Get started today. Our team will reach out within 24 hours
              to schedule a personalized security assessment.
            </p>

            {!formSubmitted ? (
              <form className={styles.ctaForm} onSubmit={handleFormSubmit}>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Full Name</label>
                    <input
                      type="text"
                      placeholder="Jane Smith"
                      className={styles.formInput}
                      value={formData.name}
                      onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Work Email</label>
                    <input
                      type="email"
                      placeholder="jane@company.com"
                      className={styles.formInput}
                      value={formData.email}
                      onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Company Name</label>
                  <input
                    type="text"
                    placeholder="Acme Corp"
                    className={styles.formInput}
                    value={formData.company}
                    onChange={e => setFormData(p => ({ ...p, company: e.target.value }))}
                    required
                  />
                </div>
                <button type="submit" className={styles.formSubmit}>
                  Request Access
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                  </svg>
                </button>
                <p className={styles.formDisclaimer}>
                  By submitting, you agree to our Terms of Service and Privacy Policy. No spam, ever.
                </p>
              </form>
            ) : (
              <div className={styles.formSuccess}>
                <div className={styles.successIcon}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <h3>Request Received</h3>
                <p>We've sent a confirmation to <strong>{formData.email}</strong>. Our team will be in touch within 24 hours.</p>
              </div>
            )}
          </div>
        </section>

        {/* ── FOOTER ── */}
        <footer className={styles.footer}>
          <div className={styles.footerTop}>
            <div className={styles.footerBrand}>
              <div className={styles.footerLogo}>
                <svg width="22" height="22" viewBox="0 0 44 44" fill="none">
                  <polygon points="22,3 41,13 41,31 22,41 3,31 3,13" fill="rgba(99,102,241,0.2)" stroke="#6366f1" strokeWidth="1.5"/>
                  <circle cx="22" cy="22" r="3" fill="#6366f1"/>
                </svg>
                <span>AI-Powered Network Analysis Platform</span>
              </div>
              <p className={styles.footerTagline}>IoT Security Intelligence</p>
            </div>
            <div className={styles.footerLinks}>
              <div className={styles.footerCol}>
                <div className={styles.footerColHead}>Product</div>
                <button onClick={onEnterDashboard} className={styles.footerLink}>Live Demo</button>
                <a href="#metrics" className={styles.footerLink}>Performance</a>
              </div>
              <div className={styles.footerCol}>
                <div className={styles.footerColHead}>Company</div>
                <button onClick={() => setShowAbout(true)} className={styles.footerLink}>About</button>
                <a href="#contact" className={styles.footerLink}>Contact</a>
              </div>
            </div>
          </div>
          <div className={styles.footerBottom}>
            <span className={styles.footerCopy}>© {new Date().getFullYear()} AI-Powered Network Analysis Platform. All rights reserved.</span>
            <div className={styles.footerBottomLinks}>
              <span className={styles.footerLink}>Privacy Policy</span>
              <span className={styles.footerLink}>Terms of Service</span>
              <span className={styles.footerLink}>Security</span>
            </div>
          </div>
        </footer>
      </div>

      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onDemoMode={() => { setShowLogin(false); setDemoNotice(true); setTimeout(() => { setDemoNotice(false); onEnterDashboard() }, 1800) }}
        />
      )}
    </>
  )
}
