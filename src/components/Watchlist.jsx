import { memo } from 'react'
import { formatIndian } from '../data/stockData'

export default memo(function Watchlist({ stocks, watchlist, toggleWatchlist }) {
  const watchlistStocks = stocks.filter(s => watchlist.includes(s.symbol))

  return (
    <section className="watchlist-section glass-card">
      <div className="section-header">
        <h2>⭐ Watchlist</h2>
        <span className="watchlist-count">{watchlistStocks.length} stocks</span>
      </div>
      {watchlistStocks.length === 0 ? (
        <div className="watchlist-empty">
          <div className="empty-icon">📋</div>
          <p>Your watchlist is empty</p>
          <span>Click the ⭐ icon on any stock to add it here</span>
        </div>
      ) : (
        <div className="watchlist-list">
          {watchlistStocks.map(s => {
            const isPositive = s.change >= 0
            return (
              <div className="watchlist-item" key={s.symbol}>
                <button
                  className="watchlist-star active"
                  onClick={() => toggleWatchlist(s.symbol)}
                  title="Remove from watchlist"
                >
                  ★
                </button>
                <div className="watchlist-info">
                  <span className="watchlist-symbol">{s.symbol}</span>
                  <span className="watchlist-name">{s.name}</span>
                </div>
                <div className="watchlist-data">
                  <div className="watchlist-price">₹{formatIndian(s.price)}</div>
                  <div className={`watchlist-change ${isPositive ? 'positive-val' : 'negative-val'}`}>
                    {isPositive ? '▲' : '▼'} {isPositive ? '+' : ''}{s.pctChange.toFixed(2)}%
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
})
