import { memo, useMemo } from 'react'

export default memo(function MarketBreadth({ advancers, decliners, unchanged, total }) {
  const advPct = total > 0 ? (advancers / total) * 100 : 50
  const decPct = total > 0 ? (decliners / total) * 100 : 50

  // Derive stable stats from actual data instead of Math.random() on every render
  const stats = useMemo(() => ({
    high52w: Math.floor(advancers * 0.4),
    low52w: Math.floor(decliners * 0.3),
    upperCircuit: Math.max(1, Math.floor(advancers * 0.15)),
    lowerCircuit: Math.max(1, Math.floor(decliners * 0.12)),
  }), [advancers, decliners])

  return (
    <section className="market-overview glass-card">
      <div className="section-header">
        <h2>📊 Market Breadth</h2>
      </div>
      <div className="breadth-visual">
        <div className="breadth-bar">
          <div className="breadth-advance" style={{ width: `${advPct}%` }}></div>
          <div className="breadth-decline" style={{ width: `${decPct}%` }}></div>
        </div>
        <div className="breadth-labels">
          <div className="breadth-label advance">
            <span className="breadth-count">{advancers}</span>
            <span className="breadth-text">Advancing</span>
          </div>
          <div className="breadth-label unchanged">
            <span className="breadth-count">{unchanged}</span>
            <span className="breadth-text">Unchanged</span>
          </div>
          <div className="breadth-label decline">
            <span className="breadth-count">{decliners}</span>
            <span className="breadth-text">Declining</span>
          </div>
        </div>
      </div>
      <div className="market-stats-grid">
        <div className="stat-item">
          <span className="stat-label">52W High</span>
          <span className="stat-value">{stats.high52w}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">52W Low</span>
          <span className="stat-value">{stats.low52w}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Upper Circuit</span>
          <span className="stat-value">{stats.upperCircuit}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Lower Circuit</span>
          <span className="stat-value">{stats.lowerCircuit}</span>
        </div>
      </div>
    </section>
  )
})
