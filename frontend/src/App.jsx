import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import Navbar from './components/Navbar'
import MetricCards from './components/MetricCards'
import LiveFeed from './components/LiveFeed'
import ThreatChart from './components/ThreatChart'
import SessionIntelligence from './components/SessionIntelligence'
import AlertTicker from './components/AlertTicker'
import LandingPage from './components/LandingPage'
import styles from './App.module.css'

const CTX_GROUPS = [
  { label: 'Cluster 0', cls: 'ctx0', color: '#3B82F6', device: 'Cluster 0' },
  { label: 'Cluster 1', cls: 'ctx1', color: '#F59E0B', device: 'Cluster 1' },
  { label: 'Cluster 2', cls: 'ctx2', color: '#8B5CF6', device: 'Cluster 2' },
]

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')
const API_URL = `${API_BASE_URL}/inspect`

function pad(n) { return String(n).padStart(4, '0') }

function useOptionalAuth0() {
  try {
    return useAuth0()
  } catch {
    return { logout: null, isAuthenticated: false, user: null, isLoading: false }
  }
}

export default function App({ authConfigured = false }) {
  const { logout, isAuthenticated, user } = useOptionalAuth0()

  const [view, setView]               = useState('landing')
  const [trafficData, setTrafficData] = useState([])
  const [rows, setRows]               = useState([])
  const [alerts, setAlerts]           = useState([])
  const [metrics, setMetrics]         = useState({
    total: 0, attacks: 0, safe: 0,
    look: 0, blocked: 0, isolated: 0,
  })
  const [ctxCounts, setCtxCounts]     = useState([0, 0, 0])
  const [running, setRunning]         = useState(false)
  const [apiOnline, setApiOnline]     = useState(null)
  const [inferenceMode, setInferenceMode] = useState(null)
  const [apiError, setApiError] = useState('')
  const [datasetError, setDatasetError] = useState('')
  const [sessionStart, setSessionStart] = useState(null)
  const [attackTypes, setAttackTypes] = useState({})  // { "DDoS Flood": 3, ... }

  const indexRef = useRef(0)
  const pktIdRef = useRef(1000)
  const timerRef = useRef(null)
  const rowsRef  = useRef([])

  useEffect(() => { rowsRef.current = rows }, [rows])

  // Load only finite 39-feature rows from the bundled CSV sample.
  useEffect(() => {
    fetch('/dataset.csv')
      .then(async response => {
        if (!response.ok) throw new Error(`Dataset request failed (${response.status}).`)
        return response.text()
      })
      .then(text => {
        const lines = text.trim().split(/\r?\n/)
        const data = []
        for (let i = 1; i < lines.length; i++) {
          const rawValues = lines[i].split(',')
          const features = rawValues.slice(0, 39).map(value => Number(value.trim()))
          const hasCompleteFeatureRow = rawValues.length === 40 &&
            rawValues.slice(0, 39).every(value => value.trim() !== '')
          if (hasCompleteFeatureRow && features.length === 39 && features.every(Number.isFinite) && rawValues[39].trim()) {
            data.push(features)
          }
        }
        if (!data.length) throw new Error('The bundled CSV contains no valid 39-feature rows.')
        setTrafficData(data)
        setDatasetError('')
      })
      .catch(error => {
        setTrafficData([])
        setDatasetError(error.message || 'Could not load the bundled demonstration dataset.')
      })
  }, [])

  // Discover whether the backend has trained models or is in explicit demo mode.
  useEffect(() => {
    fetch(`${API_BASE_URL}/health`)
      .then(async response => {
        if (!response.ok) throw new Error(`API health check failed (${response.status}).`)
        return response.json()
      })
      .then(health => {
        setApiOnline(true)
        setInferenceMode(health.inference_mode || (health.models_loaded ? 'model' : 'simulation'))
        setApiError('')
      })
      .catch(error => {
        setApiOnline(false)
        setInferenceMode(null)
        setApiError(error.message || 'Could not connect to the FastAPI backend.')
      })
  }, [])

  const processPacket = useCallback(async () => {
    if (!trafficData.length) return
    const packet = trafficData[indexRef.current % trafficData.length]
    const ip = `192.168.${Math.floor(indexRef.current / 50) + 1}.${(indexRef.current % 50) + 10}`
    indexRef.current++
    pktIdRef.current++

    let data
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source_ip: ip, features: packet }),
      })
      data = await response.json().catch(() => ({}))
      if (!response.ok) {
        const message = typeof data.detail === 'string' ? data.detail : `Inspection failed (${response.status}).`
        throw new Error(message)
      }
      if (typeof data['Is Attack'] !== 'boolean') {
        throw new Error('The API response did not include a valid classification. No event was recorded.')
      }
      const contextId = Number(data['Device Context'])
      if (!Number.isInteger(contextId) || contextId < 0 || contextId > 2) {
        throw new Error('The API returned an invalid cluster ID. No event was recorded.')
      }

      const isAttack = data['Is Attack']
      const ctxIdx = contextId
      const threatLevel = data['Threat Level'] || (isAttack ? 'look_into_it' : 'safe')
      const mitigation = data['Mitigation'] || 'No application action'
      const explanation = data['Explanation'] || 'No explanation was returned by the API.'
      const confidence = data['Class Probability'] || ''
      const attackType = data['Attack Type'] || null
      const mode = data['Inference Mode']
      if (!['model', 'simulation'].includes(mode)) {
        throw new Error('The API did not identify its inference mode. No event was recorded.')
      }
      if (typeof data['Class Probability'] !== 'string') {
        throw new Error('The API response did not include the class probability. No event was recorded.')
      }

      setApiOnline(true)
      setInferenceMode(mode)
      setApiError('')

      const now = new Date()
      const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
      const id = `FLOW-${pad(pktIdRef.current)}`

      setMetrics(current => ({
        total: current.total + 1,
        attacks: current.attacks + (isAttack ? 1 : 0),
        safe: current.safe + (isAttack ? 0 : 1),
        look: current.look + (threatLevel === 'look_into_it' ? 1 : 0),
        blocked: current.blocked + (threatLevel === 'blocked' ? 1 : 0),
        isolated: current.isolated + (threatLevel === 'isolated' ? 1 : 0),
      }))
      setCtxCounts(counts => counts.map((value, index) => index === ctxIdx ? value + 1 : value))
      if (attackType) setAttackTypes(current => ({ ...current, [attackType]: (current[attackType] || 0) + 1 }))

      setRows(current => [
        { id, ts, ctx: CTX_GROUPS[ctxIdx], isAttack, threatLevel, mitigation, ip, confidence, explanation, attackType, inferenceMode: mode, key: Date.now() },
        ...current.slice(0, 99),
      ])
      if (isAttack) {
        setAlerts(current => [
          { id, ctx: CTX_GROUPS[ctxIdx].label, explanation, mitigation, threatLevel, ts },
          ...current.slice(0, 29),
        ])
      }
    } catch (error) {
      // Never convert an API error or unavailable backend into a SAFE verdict.
      setApiError(error.message || 'Packet inspection failed. No classification was recorded.')
      if (error instanceof TypeError) setApiOnline(false)
      else setApiOnline(true)
    }
  }, [trafficData])

  useEffect(() => {
    if (running && trafficData.length) {
      timerRef.current = setInterval(processPacket, 2000)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [running, trafficData, processPacket])

  const handleToggleRunning = () => {
    const nextRunning = !running
    if (nextRunning && !sessionStart) setSessionStart(new Date())
    setRunning(nextRunning)
  }

  // ── Reset session
  const handleReset = () => {
    setRunning(false)
    setRows([])
    setAlerts([])
    setMetrics({ total: 0, attacks: 0, safe: 0, look: 0, blocked: 0, isolated: 0 })
    setCtxCounts([0, 0, 0])
    setAttackTypes({})
    setSessionStart(null)
    indexRef.current = 0
    pktIdRef.current = 1000
  }

  // ── Export CSV
  const handleExport = () => {
    const current = rowsRef.current
    if (!current.length) { alert('No events to export yet. Start the inspection first.'); return }
    const header = ['Timestamp','Flow ID','Source IP','Cluster','Predicted Label','Application Status','Attack Type','Application Note','Class Probability','Explanation']
    const csvRows = current.map(r => [
      r.ts, r.id, r.ip, r.ctx.device,
      r.isAttack ? 'ATTACK' : 'SAFE',
      r.threatLevel || '',
      r.attackType  || '',
      r.mitigation,
      r.confidence  || '',
      `"${(r.explanation || '').replace(/"/g, "'")}"`,
    ].join(','))
    const csv  = [header.join(','), ...csvRows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = `network-analysis-threat-log-${Date.now()}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  // ── Logout
  const handleLogout = () => {
    setRunning(false); setView('landing')
    if (authConfigured && logout) logout({ logoutParams: { returnTo: window.location.origin } })
  }

  if (view === 'landing') {
    return <LandingPage onEnterDashboard={() => setView('dashboard')} authConfigured={authConfigured} />
  }

  return (
    <div className={styles.app}>
      <Navbar
        apiOnline={apiOnline}
        running={running}
        onToggle={handleToggleRunning}
        onHome={() => { setRunning(false); setView('landing') }}
        user={isAuthenticated ? user : null}
        onLogout={handleLogout}
        onReset={handleReset}
        onExport={handleExport}
      />
      <main className={styles.main}>

        {/* Hero Banner */}
        <header className={styles.hero}>
          <div className={styles.heroTag}>AI-Powered Network Analysis Platform · RESEARCH DEMO</div>
          <h1 className={styles.heroTitle}>
            IoT Network Traffic<br />Analysis Dashboard
          </h1>
          <p className={styles.heroSub}>
            K-Means Cluster Routing · Random Forest Classification · 39 Numerical Flow Features
          </p>
          <div className={styles.heroDevices}>
            {CTX_GROUPS.map(g => (
              <span key={g.cls} className={styles.devicePill} style={{ '--pill-color': g.color }}>
                <span className={styles.deviceDot} style={{ background: g.color }} />
                {g.device}
              </span>
            ))}
          </div>
        </header>

        {(apiError || datasetError || inferenceMode === 'simulation') && (
          <div role={apiError || datasetError ? 'alert' : 'status'} style={{ margin: '16px 0', padding: '12px 16px', borderRadius: 10, border: '1px solid rgba(245,158,11,0.35)', background: 'rgba(245,158,11,0.08)', color: 'var(--text-primary)' }}>
            {datasetError && <div><strong>Dataset:</strong> {datasetError}</div>}
            {apiError && <div><strong>API:</strong> {apiError}</div>}
            {!apiError && !datasetError && inferenceMode === 'simulation' && <div><strong>Simulation mode:</strong> No trained model artifacts were loaded. The backend demo responses are randomized and are not machine-learning predictions. Run <code>python content_aware_ides.py</code> and restart the API to enable model inference.</div>}
          </div>
        )}

        <MetricCards metrics={metrics} />

        <AlertTicker alerts={alerts} />

        <div className={styles.grid} id="feed">
          <LiveFeed rows={rows} />
          <ThreatChart ctxCounts={ctxCounts} metrics={metrics} />
        </div>

        <SessionIntelligence
          metrics={metrics}
          attackTypes={attackTypes}
          sessionStart={sessionStart}
          apiOnline={apiOnline}
          inferenceMode={inferenceMode}
        />

      </main>
    </div>
  )
}
