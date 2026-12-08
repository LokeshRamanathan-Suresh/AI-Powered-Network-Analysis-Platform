import { useState } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import styles from './LoginModal.module.css'

function useOptionalAuth0() {
  try { return useAuth0() }
  catch { return { loginWithRedirect: null } }
}

export default function LoginModal({ onClose, onDemoMode }) {
  const { loginWithRedirect } = useOptionalAuth0()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState('login') // 'login' | 'signup'

  const handleEmailSubmit = (e) => {
    e.preventDefault()
    setLoading(true)
    if (!loginWithRedirect) { setTimeout(() => { setLoading(false); onDemoMode?.() }, 800); return }
    loginWithRedirect({
      authorizationParams: {
        screen_hint: mode,
        login_hint: email,
      },
    })
  }

  const handleGoogle = () => {
    setLoading(true)
    if (!loginWithRedirect) { setTimeout(() => { setLoading(false); onDemoMode?.() }, 800); return }
    loginWithRedirect({
      authorizationParams: {
        screen_hint: mode,
        connection: 'google-oauth2',
      },
    })
  }

  const handleMicrosoft = () => {
    setLoading(true)
    if (!loginWithRedirect) { setTimeout(() => { setLoading(false); onDemoMode?.() }, 800); return }
    loginWithRedirect({
      authorizationParams: {
        screen_hint: mode,
        connection: 'windowslive',
      },
    })
  }

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={styles.modal}>

        {/* Left panel — branding */}
        <div className={styles.left}>
          <div className={styles.leftInner}>
            <div className={styles.brand}>
              <svg width="36" height="36" viewBox="0 0 44 44" fill="none">
                <polygon points="22,3 41,13 41,31 22,41 3,31 3,13" fill="rgba(99,102,241,0.2)" stroke="#6366f1" strokeWidth="1.5"/>
                <polygon points="22,10 34,17 34,27 22,34 10,27 10,17" fill="rgba(99,102,241,0.1)" stroke="#818cf8" strokeWidth="1"/>
                <circle cx="22" cy="22" r="3.5" fill="#6366f1"/>
              </svg>
              <span className={styles.brandName}>Network Analysis</span>
            </div>

            <h2 className={styles.leftTitle}>
              AI-Powered Network<br />Analysis Platform
            </h2>
            <p className={styles.leftSub}>
              Explore a research prototype that classifies supplied IoT network-flow features with context-aware machine learning.
            </p>

            <div className={styles.statsGrid}>
              {[
                { v: '39', l: 'Flow Features' },
                { v: '3', l: 'Clusters' },
                { v: '3', l: 'Expert Models' },
                { v: '2', l: 'App Layers' },
              ].map(({ v, l }) => (
                <div key={l} className={styles.statBox}>
                  <div className={styles.statVal}>{v}</div>
                  <div className={styles.statLbl}>{l}</div>
                </div>
              ))}
            </div>

            <div className={styles.trustBadges}>
              {['Research Prototype', 'FastAPI', 'React', 'scikit-learn'].map(b => (
                <span key={b} className={styles.badge}>{b}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Right panel — form */}
        <div className={styles.right}>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>

          <div className={styles.formWrap}>
            <div className={styles.formHeader}>
              <h3 className={styles.formTitle}>
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h3>
              <p className={styles.formSub}>
                {mode === 'login'
                  ? 'Sign in to access your AI-Powered Network Analysis Platform dashboard'
                  : 'Sign in to the optional Auth0-enabled demo'}
              </p>
            </div>

            {/* SSO Buttons */}
            <div className={styles.ssoRow}>
              <button className={styles.ssoBtn} onClick={handleGoogle} disabled={loading}>
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </button>
              <button className={styles.ssoBtn} onClick={handleMicrosoft} disabled={loading}>
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#f25022" d="M1 1h10v10H1z"/>
                  <path fill="#00a4ef" d="M13 1h10v10H13z"/>
                  <path fill="#7fba00" d="M1 13h10v10H1z"/>
                  <path fill="#ffb900" d="M13 13h10v10H13z"/>
                </svg>
                Continue with Microsoft
              </button>
            </div>

            <div className={styles.divider}>
              <span>or continue with email</span>
            </div>

            <form className={styles.form} onSubmit={handleEmailSubmit}>
              <div className={styles.field}>
                <label className={styles.label}>Work Email</label>
                <input
                  type="email"
                  className={styles.input}
                  placeholder="you@company.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? (
                  <span className={styles.spinner}/>
                ) : (
                  <>
                    {mode === 'login' ? 'Sign In' : 'Create Account'}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                    </svg>
                  </>
                )}
              </button>
            </form>

            <p className={styles.switchMode}>
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                className={styles.switchBtn}
                onClick={() => setMode(m => m === 'login' ? 'signup' : 'login')}
              >
                {mode === 'login' ? 'Request Access' : 'Sign In'}
              </button>
            </p>

            <p className={styles.disclaimer}>
              By continuing, you agree to AI-Powered Network Analysis Platform's{' '}
              <span className={styles.link}>Terms of Service</span> and{' '}
              <span className={styles.link}>Privacy Policy</span>.
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}
