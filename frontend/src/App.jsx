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
  { label: 'CTX-0 · Camera',     cls: 'ctx0', color: '#3B82F6', device: 'Camera' },
  { label: 'CTX-1 · Thermostat', cls: 'ctx1', color: '#F59E0B', device: 'Thermostat' },
  { label: 'CTX-2 · Smart Lock', cls: 'ctx2', color: '#8B5CF6', device: 'Smart Lock' },
]

const API_URL = 'http://localhost:8000/inspect'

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
  const [sessionStart, setSessionStart] = useState(null)
  const [attackTypes, setAttackTypes] = useState({})  // { "DDoS Flood": 3, ... }

  const indexRef = useRef(0)
  const pktIdRef = useRef(1000)
  const timerRef = useRef(null)
  const rowsRef  = useRef([])

  useEffect(() => { rowsRef.current = rows }, [rows])

  // Load CSV dataset
  useEffect(() => {
    fetch('/dataset.csv')
      .then(r => r.text())
      .then(text => {
        const lines = text.split('\n')
        const data = []
        for (let i = 1; i < lines.length; i++) {
          const row = lines[i].split(',').map(v => Number(v.trim()))
          if (row.length >= 39 && !isNaN(row[0])) data.push(row.slice(0, 39))
        }
        setTrafficData(data.length ? data : [[...Array(39)].map(() => 0)])
      })
      .catch(() => setTrafficData([[...Array(39)].map((_, i) => i * 0.01)]))
  }, [])

  // Check API health
  useEffect(() => {
    fetch('http://localhost:8000/health')
      .then(r => r.ok ? setApiOnline(true) : setApiOnline(false))
      .catch(() => setApiOnline(false))
  }, [])

  const processPacket = useCallback(async () => {
    if (!trafficData.length) return
    const packet = trafficData[indexRef.current % trafficData.length]
    const ip = `192.168.${Math.floor(indexRef.current / 50) + 1}.${(indexRef.current % 50) + 10}`

    const simulatedCtxIdx = indexRef.current % 3
    indexRef.current++
    pktIdRef.current++

    let isAttack    = false
    let ctxIdx      = simulatedCtxIdx
    let mitigation  = 'TRAFFIC ALLOWED'
    let explanation = 'Normal benign IoT device behavior'
    let confidence  = ''
    let threatLevel = 'safe'        // 'safe' | 'look_into_it' | 'blocked' | 'isolated'
    let attackType  = null

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source_ip: ip, features: packet }),
      })

      if (res.status === 403) {
        isAttack    = true
        threatLevel = 'isolated'
        mitigation  = 'ISOLATED — PERMANENTLY BLOCKED'
        explanation = `IP ${ip} permanently isolated by AI-Powered Network Analysis Platform firewall.`
      } else {
        const data  = await res.json()
        isAttack    = Boolean(data['Is Attack'])
        ctxIdx      = simulatedCtxIdx
        mitigation  = data['Mitigation']   || (isAttack ? 'BLOCKED BY FIREWALL' : 'TRAFFIC ALLOWED')
        explanation = data['Explanation']  || explanation
        confidence  = data['Confidence']   || ''
        threatLevel = data['Threat Level'] || (isAttack ? 'blocked' : 'safe')
        attackType  = data['Attack Type']  || null
      }
      setApiOnline(true)
    } catch {
      setApiOnline(false)
      // ── Enterprise offline simulation ──────────────────────────────────────
      // 30% of packets are attacks, 70% are benign
      isAttack = Math.random() < 0.30

      if (isAttack) {
        // Realistic attack confidence distribution:
        // Look Into It : 70-84.9% confidence (35% of attacks)
        // Blocked      : 85-91.9% confidence (40% of attacks)
        // Isolated     : 92-99.9% confidence (25% of attacks)
        const r = Math.random()
        if (r < 0.35) {
          // Look Into It — low-to-mid confidence attack signal
          const conf = (70 + Math.random() * 14.9)
          confidence  = `${conf.toFixed(1)}%`
          threatLevel = 'look_into_it'
          mitigation  = 'UNDER REVIEW — Anomaly Flagged'
          explanation = 'Suspicious traffic pattern detected with moderate confidence. Requires analyst review before automated action.'
        } else if (r < 0.75) {
          // Blocked — high confidence attack
          const conf = (85 + Math.random() * 6.9)
          confidence  = `${conf.toFixed(1)}%`
          threatLevel = 'blocked'
          mitigation  = 'BLOCKED — Malicious Signature Confirmed'
          explanation = 'High-confidence malicious traffic signature detected. Firewall rule applied and source IP blacklisted.'
        } else {
          // Isolated — critical confidence attack
          const conf = (92 + Math.random() * 7.9)
          confidence  = `${conf.toFixed(1)}%`
          threatLevel = 'isolated'
          mitigation  = 'ISOLATED — Critical Threat Neutralized'
          explanation = 'Critical-confidence attack confirmed. Device isolated from network segment. Incident response initiated.'
        }
      } else {
        // Benign traffic — enterprise rule: < 85% confidence flags for review
        const conf = (74 + Math.random() * 25.9)
        confidence = `${conf.toFixed(1)}%`
        if (conf < 85) {
          threatLevel = 'look_into_it'
          mitigation  = 'UNDER REVIEW — Low Confidence'
          explanation = `Model confidence is below enterprise threshold (${conf.toFixed(1)}%). Traffic appears benign but requires analyst verification.`
        } else {
          threatLevel = 'safe'
          mitigation  = 'TRAFFIC ALLOWED'
          explanation = 'Traffic pattern matches known benign IoT device behavior. All protocol fields within normal parameters.'
        }
      }
    }

    const now = new Date()
    const ts  = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`
    const id  = `PKT-${pad(pktIdRef.current)}`

    setMetrics(m => ({
      total:    m.total + 1,
      attacks:  m.attacks + (isAttack ? 1 : 0),
      safe:     m.safe + (isAttack ? 0 : 1),
      look:     m.look     + (threatLevel === 'look_into_it' ? 1 : 0),
      blocked:  m.blocked  + (threatLevel === 'blocked'      ? 1 : 0),
      isolated: m.isolated + (threatLevel === 'isolated'     ? 1 : 0),
    }))
    setCtxCounts(c => c.map((v, i) => i === ctxIdx ? v + 1 : v))

    if (attackType) {
      setAttackTypes(a => ({ ...a, [attackType]: (a[attackType] || 0) + 1 }))
    }

    setRows(r => [
      { id, ts, ctx: CTX_GROUPS[ctxIdx], isAttack, threatLevel, mitigation, ip, confidence, explanation, attackType, key: Date.now() },
      ...r.slice(0, 99),
    ])

    if (isAttack) {
      setAlerts(a => [
        { id, ctx: CTX_GROUPS[ctxIdx].label, explanation, mitigation, threatLevel, ts },
        ...a.slice(0, 29),
      ])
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
    const header = ['Timestamp','Packet ID','Source IP','Device','Verdict','Threat Level','Attack Type','Mitigation','Confidence','Explanation']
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
          <div className={styles.heroTag}>AI-Powered Network Analysis Platform · COMMAND CENTER</div>
          <h1 className={styles.heroTitle}>
            Real-Time IoT Threat<br />Intelligence Platform
          </h1>
          <p className={styles.heroSub}>
            K-Means Context Routing · Random Forest Classification · Explainable AI Verdicts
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
        />

      </main>
    </div>
  )
}
