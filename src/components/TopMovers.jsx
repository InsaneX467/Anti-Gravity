import { memo } from 'react'
import { formatIndian } from '../data/stockData'

export default memo(function TopMovers({ gainers, losers, moverType, setMoverType }) {
  const movers = moverType === 'gainers' ? gainers : losers

  return (
    <section className="gainers-losers glass-card">
      <div className="section-header">
        <h2>🔄 Top Movers</h2>
        <div className="gl-toggle">
          <button
            className={`gl-btn ${moverType === 'gainers' ? 'active' : ''}`}
            data-type="gainers"
            onClick={() => setMoverType('gainers')}
          >
            ▲ Gainers
          </button>
          <button
            className={`gl-btn ${moverType === 'losers' ? 'active' : ''}`}
            data-type="losers"
            onClick={() => setMoverType('losers')}
          >
            ▼ Losers
          </button>
        </div>
      </div>
      <div className="movers-list">
        {movers.map(s => {
          const isPositive = s.change >= 0
          return (
            <div className="mover-item" key={s.symbol}>
              <div className="mover-info">
                <span className="mover-symbol">{s.symbol}</span>
                <span className="mover-name">{s.name}</span>
              </div>
              <div className="mover-data">
                <div className="mover-price">₹{formatIndian(s.price)}</div>
                <div className={`mover-change ${isPositive ? 'positive-val' : 'negative-val'}`}>
                  {isPositive ? '+' : ''}{s.pctChange.toFixed(2)}%
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
})
