import { Doughnut, Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement,
} from 'chart.js'
import styles from './ThreatChart.module.css'

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement)

export default function ThreatChart({ ctxCounts, metrics }) {
  const total = metrics.total || 1

  const doughnutData = {
    labels: ['Benign Predictions', 'Attack Labels'],
    datasets: [{
      data: [metrics.safe || 0, metrics.attacks || 0],
      backgroundColor: ['rgba(5,150,105,0.75)', 'rgba(220,38,38,0.75)'],
      borderColor:     ['#059669', '#DC2626'],
      borderWidth: 2,
      hoverOffset: 8,
    }],
  }

  const barData = {
    labels: ['Cluster 0', 'Cluster 1', 'Cluster 2'],
    datasets: [{
      label: 'Flows',
      data: ctxCounts,
      backgroundColor: ['rgba(30,58,138,0.55)', 'rgba(217,119,6,0.55)', 'rgba(124,58,237,0.55)'],
      borderColor:     ['#1E3A8A', '#D97706', '#7C3AED'],
      borderWidth: 1,
      borderRadius: 5,
    }],
  }

  const tickColor  = '#8B949E'
  const gridColor  = 'rgba(240,246,252,0.05)'
  const legendColor = '#8B949E'

  const doughnutOpts = {
    responsive: true,
    cutout: '72%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: legendColor, font: { family: 'Inter', size: 11 }, padding: 16, boxWidth: 10 },
      },
      tooltip: {
        callbacks: {
          label: ctx => ` ${ctx.label}: ${ctx.parsed} (${((ctx.parsed / total) * 100).toFixed(1)}%)`,
        },
      },
    },
  }

  const barOpts = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        ticks: { color: tickColor, font: { family: 'Inter', size: 10 } },
        grid: { color: gridColor },
      },
      y: {
        ticks: { color: tickColor, font: { family: 'Inter', size: 10 } },
        grid: { color: gridColor },
      },
    },
  }

  return (
    <div className={styles.stack} id="analytics">
      <div className={styles.panel}>
        <div className={styles.header}>Predicted Label Distribution</div>
        <div className={styles.chartWrap}>
          <Doughnut data={doughnutData} options={doughnutOpts} />
        </div>
        {metrics.total > 0 && (
          <div className={styles.centerLabel}>
            <div className={styles.centerVal} style={{ color: 'var(--red)' }}>
              {((metrics.attacks / total) * 100).toFixed(1)}%
            </div>
            <div className={styles.centerSub}>attack-label rate</div>
          </div>
        )}
      </div>

      <div className={styles.panel}>
        <div className={styles.header}>Cluster Flow Distribution</div>
        <div className={styles.chartWrap}>
          <Bar data={barData} options={barOpts} />
        </div>
      </div>
    </div>
  )
}
