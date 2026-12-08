import styles from './Navbar.module.css'

export default function Navbar({ apiOnline, running, onToggle, onHome, user, onLogout, onReset, onExport }) {
  return (
    <nav className={styles.nav}>
      {/* Left: Logo — click to go home */}
      <button className={styles.logo} onClick={onHome} title="Return to Home">
        <svg className={styles.logoMark} viewBox="0 0 44 44" fill="none">
          <polygon points="22,3 41,13 41,31 22,41 3,31 3,13" fill="rgba(59,130,246,0.12)" stroke="#3B82F6" strokeWidth="1.5"/>
          <polygon points="22,10 34,17 34,27 22,34 10,27 10,17" fill="rgba(59,130,246,0.06)" stroke="#3B82F6" strokeWidth="0.8"/>
          <text x="22" y="27" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700" fill="#3B82F6" textAnchor="middle">AI</text>
        </svg>
        <div>
          <div className={styles.logoName}>AI-Powered Network Analysis Platform</div>
          <div className={styles.logoSub}>Command Center</div>
        </div>
      </button>

      {/* Center: Nav links */}
      <ul className={styles.links}>
        <li><a href="#feed">Sample Feed</a></li>
        <li><a href="#analytics">Analytics</a></li>
        <li><a href="#session-intelligence">Session Analytics</a></li>
      </ul>

      {/* Right: Controls */}
      <div className={styles.right}>
        {/* API Status */}
        <div className={`${styles.apiStatus} ${
          apiOnline === true ? styles.online :
          apiOnline === false ? styles.offline :
          styles.checking
        }`}>
          <span className={`status-dot ${
            apiOnline === true ? 'online' :
            apiOnline === false ? 'offline' :
            'checking'
          }`} />
          {apiOnline === true ? 'API Online' : apiOnline === false ? 'API Offline' : 'Connecting...'}
        </div>

        {/* Export log */}
        <button
          id="export-log-btn"
          className={`${styles.ctaSmall} ${styles.ctaOutline}`}
          onClick={onExport}
          title="Export threat log as CSV"
        >
          ↓ Export Log
        </button>

        {/* Reset session */}
        <button
          id="reset-session-btn"
          className={`${styles.ctaSmall} ${styles.ctaDanger}`}
          onClick={onReset}
          title="Clear all events and reset counters"
        >
          ↺ Reset
        </button>

        {/* Start / Stop inspection */}
        <button
          id="toggle-inspection-btn"
          className={`${styles.cta} ${running ? styles.ctaStop : styles.ctaStart}`}
          onClick={onToggle}
        >
          {running ? '⏹ Stop Inspection' : '▶ Start Inspection'}
        </button>

        {/* User avatar / logout */}
        {user ? (
          <div className={styles.userArea}>
            <div className={styles.avatar} title={user.email || user.name}>
              {user.picture
                ? <img src={user.picture} alt={user.name} className={styles.avatarImg} />
                : <span>{(user.name || 'U')[0].toUpperCase()}</span>
              }
            </div>
            <button className={`${styles.ctaSmall} ${styles.ctaGhost}`} onClick={onLogout} title="Logout">
              Logout
            </button>
          </div>
        ) : null}
      </div>
    </nav>
  )
}
