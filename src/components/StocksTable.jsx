import { memo } from 'react'
import { formatIndian, formatVolume } from '../data/stockData'

function MiniSparkline({ data, positive }) {
  if (!data || data.length < 2) return null
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const w = 64, h = 24
  const points = data.map((v, i) =>
    `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * (h - 2) - 1}`
  ).join(' ')
  const color = positive ? '#10b981' : '#ef4444'
  return (
    <svg className="sparkline-svg" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default memo(function StocksTable({ stocks, tableFilter, setTableFilter, watchlist, toggleWatchlist, onStockClick }) {
  return (
    <section className="stocks-table-section glass-card">
      <div className="section-header">
        <h2>📋 Market Watch</h2>
        <div className="table-filters">
          {['all', 'gainers', 'losers', 'volume'].map(f => (
            <button
              key={f}
              className={`filter-btn ${tableFilter === f ? 'active' : ''}`}
              onClick={() => setTableFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div className="table-wrapper">
        <table className="stocks-table">
          <thead>
            <tr>
              <th></th>
              <th>Symbol</th>
              <th>Company</th>
              <th className="text-right">LTP (₹)</th>
              <th className="text-right">Change</th>
              <th className="text-right">% Change</th>
              <th className="text-center">Trend</th>
              <th className="text-right">Volume</th>
              <th className="text-center">Sector</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map(s => {
              const isPositive = s.change >= 0
              const cls = isPositive ? 'positive-val' : 'negative-val'
              const inWL = watchlist?.includes(s.symbol)
              return (
                <tr key={s.symbol} onClick={() => onStockClick?.(s)} className="stock-row-clickable">
                  <td>
                    {toggleWatchlist && (
                      <button className={`watchlist-star-btn ${inWL ? 'active' : ''}`}
                        onClick={(e) => { e.stopPropagation(); toggleWatchlist(s.symbol) }}>
                        {inWL ? '★' : '☆'}
                      </button>
                    )}
                  </td>
                  <td>
                    <div className="stock-symbol">{s.symbol}</div>
                  </td>
                  <td>
                    <div className="stock-name">{s.name}</div>
                  </td>
                  <td className="text-right">
                    <span className="stock-ltp">₹{formatIndian(s.price)}</span>
                  </td>
                  <td className="text-right">
                    <span className={`stock-change-val ${cls}`}>
                      {isPositive ? '+' : ''}{s.change.toFixed(2)}
                    </span>
                  </td>
                  <td className="text-right">
                    <span className={`stock-change-pct ${cls}`}>
                      {isPositive ? '+' : ''}{s.pctChange.toFixed(2)}%
                    </span>
                  </td>
                  <td className="text-center">
                    <MiniSparkline data={s.history?.slice(-30)} positive={isPositive} />
                  </td>
                  <td className="text-right" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                    {formatVolume(s.volume)}
                  </td>
                  <td className="text-center">
                    <span className="sector-tag">{s.sector}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
})
