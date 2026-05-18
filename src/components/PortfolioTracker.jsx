import { useState, useEffect, memo } from 'react'
import { formatIndian } from '../data/stockData'

const DEFAULT_HOLDINGS = [
  { symbol: 'RELIANCE', qty: 10, buyPrice: 2880.00 },
  { symbol: 'TCS', qty: 5, buyPrice: 3750.00 },
  { symbol: 'HDFCBANK', qty: 15, buyPrice: 1650.00 },
  { symbol: 'INFY', qty: 20, buyPrice: 1500.00 },
  { symbol: 'ITC', qty: 50, buyPrice: 440.00 },
]

export default memo(function PortfolioTracker({ stocks }) {
  const [holdings, setHoldings] = useState(() => {
    try {
      const saved = localStorage.getItem('sp-portfolio')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch { /* ignore */ }
    return DEFAULT_HOLDINGS
  })

  const [showAdd, setShowAdd] = useState(false)
  const [newSymbol, setNewSymbol] = useState('')
  const [newQty, setNewQty] = useState('')
  const [newBuyPrice, setNewBuyPrice] = useState('')
  const [addError, setAddError] = useState('')

  // Persist holdings to localStorage
  useEffect(() => {
    localStorage.setItem('sp-portfolio', JSON.stringify(holdings))
  }, [holdings])

  const addHolding = () => {
    setAddError('')
    if (!newSymbol || !newQty || !newBuyPrice) {
      setAddError('Please fill all fields')
      return
    }
    const symbol = newSymbol.toUpperCase().trim()
    if (holdings.find(h => h.symbol === symbol)) {
      setAddError(`${symbol} already in portfolio`)
      return
    }
    const qty = parseInt(newQty)
    const buyPrice = parseFloat(newBuyPrice)
    if (isNaN(qty) || qty <= 0) { setAddError('Invalid quantity'); return }
    if (isNaN(buyPrice) || buyPrice <= 0) { setAddError('Invalid price'); return }

    setHoldings([...holdings, { symbol, qty, buyPrice }])
    setNewSymbol('')
    setNewQty('')
    setNewBuyPrice('')
    setShowAdd(false)
    setAddError('')
  }

  const removeHolding = (symbol) => {
    setHoldings(holdings.filter(h => h.symbol !== symbol))
  }

  // Calculate portfolio values
  const portfolioData = holdings.map(h => {
    const stock = stocks.find(s => s.symbol === h.symbol)
    const currentPrice = stock ? stock.price : h.buyPrice
    const invested = h.qty * h.buyPrice
    const current = h.qty * currentPrice
    const pnl = current - invested
    const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0
    return { ...h, currentPrice, invested, current, pnl, pnlPct, found: !!stock }
  })

  const totalInvested = portfolioData.reduce((a, b) => a + b.invested, 0)
  const totalCurrent = portfolioData.reduce((a, b) => a + b.current, 0)
  const totalPnl = totalCurrent - totalInvested
  const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0
  const isPositiveTotal = totalPnl >= 0

  return (
    <section className="portfolio-section glass-card">
      <div className="section-header">
        <h2>💼 Portfolio Tracker</h2>
        <button className="portfolio-add-btn" onClick={() => { setShowAdd(!showAdd); setAddError('') }}>
          {showAdd ? '✕' : '+ Add'}
        </button>
      </div>

      {/* Portfolio Summary */}
      <div className="portfolio-summary">
        <div className="portfolio-total">
          <div className="portfolio-total-label">Total Value</div>
          <div className="portfolio-total-value">₹{formatIndian(totalCurrent)}</div>
        </div>
        <div className="portfolio-pnl-box">
          <div className="portfolio-total-label">P&L</div>
          <div className={`portfolio-pnl-value ${isPositiveTotal ? 'positive-val' : 'negative-val'}`}>
            {isPositiveTotal ? '+' : ''}₹{formatIndian(Math.abs(totalPnl))}
            <span className="portfolio-pnl-pct">
              ({isPositiveTotal ? '+' : ''}{totalPnlPct.toFixed(2)}%)
            </span>
          </div>
        </div>
        <div className="portfolio-invested-box">
          <div className="portfolio-total-label">Invested</div>
          <div className="portfolio-invested-value">₹{formatIndian(totalInvested)}</div>
        </div>
      </div>

      {/* Add Holding Form */}
      {showAdd && (
        <div className="portfolio-add-form">
          <input
            type="text"
            placeholder="Symbol (e.g. SBIN)"
            value={newSymbol}
            onChange={e => setNewSymbol(e.target.value)}
            className="pf-input"
          />
          <input
            type="number"
            placeholder="Qty"
            value={newQty}
            onChange={e => setNewQty(e.target.value)}
            className="pf-input pf-input-sm"
            min="1"
          />
          <input
            type="number"
            placeholder="Buy Price"
            value={newBuyPrice}
            onChange={e => setNewBuyPrice(e.target.value)}
            className="pf-input pf-input-sm"
            min="0.01"
            step="0.01"
          />
          <button className="pf-add-confirm" onClick={addHolding}>Add</button>
        </div>
      )}
      {addError && <div className="pf-error">{addError}</div>}

      {/* Holdings List */}
      <div className="portfolio-holdings">
        {portfolioData.length === 0 && (
          <div className="watchlist-empty">
            <div className="empty-icon">💼</div>
            <p>No holdings yet</p>
            <span>Click "+ Add" to add your first holding</span>
          </div>
        )}
        {portfolioData.map(h => {
          const isPos = h.pnl >= 0
          return (
            <div className="portfolio-holding-item" key={h.symbol}>
              <div className="holding-main">
                <div className="holding-info">
                  <span className="holding-symbol">{h.symbol}</span>
                  <span className="holding-qty">{h.qty} shares @ ₹{formatIndian(h.buyPrice)}</span>
                </div>
                <button className="holding-remove" onClick={() => removeHolding(h.symbol)} title="Remove">✕</button>
              </div>
              <div className="holding-values">
                <div className="holding-current">
                  <span className="holding-val-label">Current</span>
                  <span className="holding-val">₹{formatIndian(h.current)}</span>
                </div>
                <div className="holding-pnl">
                  <span className="holding-val-label">P&L</span>
                  <span className={`holding-val ${isPos ? 'positive-val' : 'negative-val'}`}>
                    {isPos ? '+' : ''}₹{formatIndian(Math.abs(h.pnl))}
                    <small> ({isPos ? '+' : ''}{h.pnlPct.toFixed(2)}%)</small>
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
})
