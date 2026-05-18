import { useEffect, useRef, memo } from 'react'
import { Chart } from 'chart.js/auto'
import { formatIndian } from '../data/stockData'

export default memo(function IndexCard({ indexKey, data, active, onClick }) {
  const chartRef = useRef(null)
  const chartInstance = useRef(null)

  // Cleanup on unmount only
  useEffect(() => {
    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy()
        chartInstance.current = null
      }
    }
  }, [])

  // Create or update chart
  useEffect(() => {
    if (!chartRef.current || !data.history) return

    const isPositive = data.change >= 0
    const color = isPositive ? '#10b981' : '#ef4444'
    const bgColor = isPositive ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)'

    if (chartInstance.current) {
      // Update data in place — no destroy/recreate
      const ds = chartInstance.current.data.datasets[0]
      ds.data = data.history
      ds.borderColor = color
      ds.backgroundColor = bgColor
      chartInstance.current.data.labels = data.history.map((_, i) => i)
      chartInstance.current.update('none')
      return
    }

    // First render — create chart
    const ctx = chartRef.current.getContext('2d')
    chartInstance.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.history.map((_, i) => i),
        datasets: [{
          data: data.history,
          borderColor: color,
          borderWidth: 1.5,
          fill: true,
          backgroundColor: bgColor,
          pointRadius: 0,
          tension: 0.4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: { display: false },
          y: { display: false },
        },
        animation: { duration: 0 },
      },
    })
  }, [data.history, data.change])

  const isPositive = data.change >= 0

  return (
    <div
      className={`index-card ${active ? 'active' : ''}`}
      onClick={onClick}
    >
      <div className="index-card-header">
        <div className="index-name">{data.name}</div>
        <div className={`index-badge ${data.exchange === 'NSE' ? 'nse' : 'bse'}`}>
          {data.exchange}
        </div>
      </div>
      <div className="index-card-body">
        <div className="index-price">{formatIndian(data.value)}</div>
        <div className={`index-change ${isPositive ? 'positive' : 'negative'}`}>
          <span>{isPositive ? '▲' : '▼'}</span>
          <span className="change-pts">{isPositive ? '+' : ''}{data.change.toFixed(2)}</span>
          <span className="change-pct">({isPositive ? '+' : ''}{data.pctChange.toFixed(2)}%)</span>
        </div>
      </div>
      <div className="index-card-chart">
        <canvas ref={chartRef}></canvas>
      </div>
    </div>
  )
})
