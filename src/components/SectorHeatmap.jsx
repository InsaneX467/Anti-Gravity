import { memo } from 'react'

export default memo(function SectorHeatmap({ sectors }) {
  const getColor = (change) => {
    if (change > 2) return 'rgba(16, 185, 129, 0.85)'
    if (change > 1) return 'rgba(16, 185, 129, 0.6)'
    if (change > 0) return 'rgba(16, 185, 129, 0.35)'
    if (change > -1) return 'rgba(239, 68, 68, 0.35)'
    if (change > -2) return 'rgba(239, 68, 68, 0.6)'
    return 'rgba(239, 68, 68, 0.85)'
  }

  return (
    <section className="sector-heatmap glass-card">
      <div className="section-header">
        <h2>🏢 Sector Performance</h2>
      </div>
      <div className="heatmap-grid">
        {sectors.map(s => (
          <div
            key={s.key}
            className="heatmap-cell"
            style={{ background: getColor(s.change) }}
            title={`${s.name}: ${s.change >= 0 ? '+' : ''}${s.change.toFixed(2)}%`}
          >
            <div className="heatmap-cell-name">{s.name}</div>
            <div className="heatmap-cell-value">
              {s.change >= 0 ? '+' : ''}{s.change.toFixed(2)}%
            </div>
          </div>
        ))}
      </div>
    </section>
  )
})
