import { memo } from 'react'
import { formatIndian } from '../data/stockData'

export default memo(function TickerStrip({ stocks }) {
  // Duplicate for seamless scroll
  const items = [...stocks, ...stocks]

  return (
    <div className="ticker-strip">
      <div className="ticker-track">
        {items.map((s, i) => {
          const isPositive = s.change >= 0
          return (
            <div className="ticker-item" key={`${s.symbol}-${i}`}>
              <span className="ticker-symbol">{s.symbol}</span>
              <span className="ticker-price">₹{formatIndian(s.price)}</span>
              <span className={`ticker-change ${isPositive ? 'positive' : 'negative'}`}>
                {isPositive ? '▲' : '▼'} {isPositive ? '+' : ''}{s.pctChange.toFixed(2)}%
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
})
