import { useState, useEffect } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import AboutModal from './AboutModal'
import LoginModal from './LoginModal'
import styles from './LandingPage.module.css'

function useOptionalAuth0() {
  try {
    return useAuth0()
  } catch {
    return { isAuthenticated: false, user: null }
  }
}

const STATS = [
  { value: '10,000', label: 'Sample Flows', sub: 'Bundled dashboard dataset' },
  { value: '39', label: 'Input Features', sub: 'Numeric flow attributes' },
  { value: '3', label: 'Expert Models', sub: 'K-Means-routed clusters' },
  { value: '2', label: 'Application Layers', sub: 'React frontend + FastAPI' },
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
    body: 'K-Means assigns each supplied feature vector to one of three unsupervised clusters. A Random Forest expert is trained for each cluster; cluster IDs are not device-type labels.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
      </svg>
    ),
    label: 'PERFORMANCE',
    title: 'Reproducible Evaluation',
    body: 'A deterministic holdout evaluation compares a global Random Forest baseline with the K-Means plus expert-model pipeline. Results are generated locally from the selected dataset.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35M11 8v6M8 11h6"/>
      </svg>
    ),
    label: 'TRANSPARENCY',
    title: 'Readable Classification Results',
    body: 'The API returns the predicted dataset label, class probability, cluster ID, and a rule-based description. SHAP is an optional offline exploration and is not used by API inference.',
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>
      </svg>
    ),
    label: 'ARCHITECTURE',
    title: 'Flow-Feature Analysis',
    body: 'The prototype accepts precomputed network-flow features. It does not capture packets from a live network interface or enforce operating-system firewall rules.',
  },
]

const HOW_IT_WORKS = [
  { step: '01', title: 'Provide Features', desc: 'Load a row of 39 finite numeric network-flow features from the bundled CSV sample or a compatible dataset.' },
  { step: '02', title: 'Route', desc: 'The fitted K-Means model assigns the feature vector to one of three unsupervised clusters.' },
  { step: '03', title: 'Classify', desc: 'The Random Forest expert associated with that cluster predicts a dataset label.' },
  { step: '04', title: 'Review', desc: 'The API returns the label, class probability, cluster ID, and application-level status.' },
]

export default function LandingPage({ onEnterDashboard }) {
  const { isAuthenticated, user } = useOptionalAuth0()
  const [showAbout, setShowAbout] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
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
              onClick={onEnterDashboard}
            >
              Open Dashboard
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
            IoT Flow-Classification Research Prototype
          </div>

          <h1 className={styles.heroTitle}>
            Analyze IoT Network Flows<br />
            <span className={styles.heroGradText}>with Context-Aware ML.</span>
          </h1>

          <p className={styles.heroSub}>
            Explore a research prototype that applies context-aware machine learning to precomputed IoT network-flow features.
          </p>

          <div className={styles.heroCtas}>
            <button className={styles.ctaPrimary} onClick={handleLogin}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
              </svg>
              Optional Sign In
            </button>
            <button className={styles.ctaSecondary} onClick={onEnterDashboard}>
              Explore Dashboard →
            </button>
          </div>

          <div className={styles.trustRow}>
            <div className={styles.trustLogos}>
              {[
                { label: '10,000 Sample Flows', sub: 'Bundled demonstration CSV' },
                { label: 'Open Architecture', sub: 'React + FastAPI + scikit-learn' },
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
              <h2 className={styles.sectionTitle}>Context-aware analysis.<br />Reproducible experiments.</h2>
              <p className={styles.sectionSub}>
                This prototype explores whether routing each supplied feature vector
                to a cluster-specific Random Forest expert is useful. Cluster IDs are learned from data and are not device labels.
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
              <h2 className={styles.sectionTitle}>From feature vector to model classification.</h2>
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
                <h2 className={styles.sectionTitle}>Designed for transparent<br />technical evaluation.</h2>
                <p className={styles.sectionSub}>
                  The prototype exposes FastAPI endpoints and a sample-flow dashboard. API responses can be inspected locally and evaluation can be reproduced with the included scripts.
                </p>
                <ul className={styles.pillarList}>
                  {['FastAPI REST endpoints', 'Random Forest classification', 'K-Means clustering', 'CSV threat-log export', 'Application-level IP state'].map(item => (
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
                    <span className={styles.terminalTitle}>network-analysis · illustrative response</span>
                  </div>
                  <div className={styles.terminalBody}>
                    <div className={styles.termLine}><span className={styles.termPrompt}>$</span> <span className={styles.termCmd}>netguard inspect --packet PKT-1247</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>source_ip</span>   <span className={styles.termVal}>192.168.4.22</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>device_ctx</span>  <span className={styles.termVal}>Cluster 0</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>model</span>       <span className={styles.termVal}>RandomForest expert 0</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>latency</span>     <span className={styles.termVal}>not benchmarked</span></div>
                    <div className={styles.termLine}>&nbsp;</div>
                    <div className={`${styles.termLine} ${styles.termAlert}`}>
                      EXAMPLE CLASSIFICATION OUTPUT
                    </div>
                    <div className={styles.termLine}><span className={styles.termKey}>class_probability</span>  <span className={styles.termHighlight}>illustrative</span></div>
                    <div className={styles.termLine}><span className={styles.termKey}>mitigation</span>  <span className={styles.termRed}>application-level review</span></div>
                    <div className={styles.termLine}>&nbsp;</div>
                    <div className={styles.termLine}><span className={styles.termMuted}># SHAP is not part of API inference</span></div>
                    <div className={styles.termLine}><span className={styles.termMuted}>  Rule-based category text; no SHAP values returned</span></div>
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
            <h2 className={styles.ctaTitle}>Explore the IoT network-flow analysis demo</h2>
            <p className={styles.ctaSub}>
              Explore the dashboard locally using the included demonstration dataset and documented training pipeline.
            </p>

            <div className={styles.ctaForm}>
              <p className={styles.ctaSub}>
                This repository is an academic prototype. Start the local dashboard to explore the bundled sample-flow demonstration.
              </p>
              <button type="button" className={styles.formSubmit} onClick={onEnterDashboard}>
                Open Dashboard →
              </button>
              <p className={styles.formDisclaimer}>
                Model-based predictions require training the included models first. Without model artifacts, the API identifies its output as simulation.
              </p>
            </div>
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
                <button onClick={onEnterDashboard} className={styles.footerLink}>Sample Dashboard</button>
                <a href="#metrics" className={styles.footerLink}>Project Metrics</a>
              </div>
              <div className={styles.footerCol}>
                <div className={styles.footerColHead}>Company</div>
                <button onClick={() => setShowAbout(true)} className={styles.footerLink}>About</button>
                <a href="#contact" className={styles.footerLink}>Getting Started</a>
              </div>
            </div>
          </div>
          <div className={styles.footerBottom}>
            <span className={styles.footerCopy}>© {new Date().getFullYear()} AI-Powered Network Analysis Platform. All rights reserved.</span>
            <div className={styles.footerBottomLinks}>
              <span className={styles.footerLink}>Research Prototype</span>
              <span className={styles.footerLink}>Local Demonstration</span>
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
