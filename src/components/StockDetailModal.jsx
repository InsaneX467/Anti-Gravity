import { useState, useEffect, useRef } from 'react'
import { Chart } from 'chart.js/auto'
import { formatIndian, formatVolume } from '../data/stockData'

export default function StockDetailModal({ stock, onClose, watchlist, toggleWatchlist, wallet, onExecuteTrade, onGoToTrading }) {
  const chartRef = useRef(null)
  const chartInstance = useRef(null)
  const [quickAction, setQuickAction] = useState(null) // 'buy' or 'sell'
  const [quickQty, setQuickQty] = useState('')
  const [quickError, setQuickError] = useState('')
  const [quickSuccess, setQuickSuccess] = useState('')

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [onClose])

  useEffect(() => {
    if (!chartRef.current || !stock?.history) return

    if (chartInstance.current) {
      chartInstance.current.destroy()
      chartInstance.current = null
    }

    const ctx = chartRef.current.getContext('2d')
    const isPositive = stock.change >= 0
    const lineColor = isPositive ? '#10b981' : '#ef4444'

    const gradient = ctx.createLinearGradient(0, 0, 0, 220)
    gradient.addColorStop(0, isPositive ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')

    chartInstance.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: stock.history.map((_, i) => i),
        datasets: [{
          data: stock.history,
          borderColor: lineColor,
          borderWidth: 2,
          fill: true,
          backgroundColor: gradient,
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: lineColor,
          pointHoverBorderColor: '#fff',
          pointHoverBorderWidth: 2,
          tension: 0.3,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(17,24,39,0.95)',
            titleColor: '#f1f5f9',
            bodyColor: '#94a3b8',
            borderColor: 'rgba(99,102,241,0.3)',
            borderWidth: 1,
            padding: 12,
            displayColors: false,
            callbacks: {
              title: () => stock.symbol,
              label: (item) => `₹ ${formatIndian(item.raw)}`,
            },
          },
        },
        scales: {
          x: { display: false },
          y: {
            position: 'right',
            grid: { color: 'rgba(51,65,85,0.15)', drawBorder: false },
            ticks: {
              color: '#64748b',
              font: { size: 10, family: 'JetBrains Mono' },
              callback: v => formatIndian(v),
            },
          },
        },
        animation: { duration: 800, easing: 'easeOutQuart' },
      },
    })

    return () => {
      chartInstance.current?.destroy()
      chartInstance.current = null
    }
  }, [stock])

  if (!stock) return null

  const isPositive = stock.change >= 0
  const inWatchlist = watchlist?.includes(stock.symbol)

  // Simulated fundamental metrics
  const high52w = stock.price * (1 + Math.random() * 0.25 + 0.05)
  const low52w = stock.price * (1 - Math.random() * 0.2 - 0.05)
  const dayHigh = Math.max(...stock.history.slice(-20))
  const dayLow = Math.min(...stock.history.slice(-20))

  const metrics = [
    { label: 'Day High', value: `₹${formatIndian(dayHigh)}`, cls: 'positive-val' },
    { label: 'Day Low', value: `₹${formatIndian(dayLow)}`, cls: 'negative-val' },
    { label: '52W High', value: `₹${formatIndian(high52w)}`, cls: 'positive-val' },
    { label: '52W Low', value: `₹${formatIndian(low52w)}`, cls: 'negative-val' },
    { label: 'P/E Ratio', value: (15 + Math.random() * 35).toFixed(1), cls: '' },
    { label: 'Market Cap', value: formatVolume(stock.price * (Math.random() * 5e9 + 5e8)), cls: '' },
    { label: 'Avg Volume', value: formatVolume(stock.volume), cls: '' },
    { label: 'Div Yield', value: (Math.random() * 3).toFixed(2) + '%', cls: '' },
  ]

  const handleQuickTrade = () => {
    setQuickError('')
    const qty = parseInt(quickQty)
    if (!qty || qty <= 0) { setQuickError('Enter valid quantity'); return }
    const total = qty * stock.price
    if (quickAction === 'buy' && wallet && total > wallet.balance) {
      setQuickError(`Insufficient balance. Need ₹${formatIndian(total)}`)
      return
    }

    onExecuteTrade?.({
      symbol: stock.symbol,
      action: quickAction,
      segment: 'cash',
      qty,
      price: stock.price,
      total,
      timestamp: new Date().toISOString(),
    })

    setQuickSuccess(`${quickAction.toUpperCase()} ${qty} ${stock.symbol} @ ₹${formatIndian(stock.price)}`)
    setQuickQty('')
    setQuickAction(null)
    setTimeout(() => setQuickSuccess(''), 3000)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div className="modal-stock-info">
            <div className="modal-symbol-row">
              <span className="modal-symbol">{stock.symbol}</span>
              <span className="modal-sector-badge">{stock.sector}</span>
              {toggleWatchlist && (
                <button
                  className={`modal-watchlist-btn ${inWatchlist ? 'active' : ''}`}
                  onClick={() => toggleWatchlist(stock.symbol)}
                >
                  {inWatchlist ? '★ In Watchlist' : '☆ Add to Watchlist'}
                </button>
              )}
            </div>
            <div className="modal-name">{stock.name}</div>
            <div className="modal-price-row">
              <span className="modal-price">₹{formatIndian(stock.price)}</span>
              <span className={`modal-change ${isPositive ? 'positive' : 'negative'}`}>
                {isPositive ? '▲' : '▼'} {isPositive ? '+' : ''}{stock.change.toFixed(2)} ({isPositive ? '+' : ''}{stock.pctChange.toFixed(2)}%)
              </span>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Body */}
        <div className="modal-body">
          <div className="modal-chart-area">
            <div className="modal-chart-label">Intraday Price Movement</div>
            <div className="modal-chart-wrapper">
              <canvas ref={chartRef}></canvas>
            </div>
            <div className="modal-volume-bar">
              <span className="modal-vol-label">Volume</span>
              <span className="modal-vol-value">{formatVolume(stock.volume)}</span>
              <div className="modal-vol-bar-track">
                <div className="modal-vol-bar-fill" style={{
                  width: `${Math.min(100, (stock.volume / 15000000) * 100)}%`,
                  background: isPositive
                    ? 'linear-gradient(90deg, #10b981, #34d399)'
                    : 'linear-gradient(90deg, #ef4444, #f87171)',
                }}></div>
              </div>
            </div>
          </div>

          <div className="modal-stats-area">
            <div className="modal-stats-title">Key Statistics</div>
            <div className="modal-stats-grid">
              {metrics.map(m => (
                <div key={m.label} className="modal-stat-cell">
                  <span className="modal-stat-label">{m.label}</span>
                  <span className={`modal-stat-value ${m.cls}`}>{m.value}</span>
                </div>
              ))}
            </div>

            <div className="modal-prev-close">
              <div className="modal-stat-cell">
                <span className="modal-stat-label">Prev Close</span>
                <span className="modal-stat-value">₹{formatIndian(stock.prevClose)}</span>
              </div>
              <div className="modal-stat-cell">
                <span className="modal-stat-label">Open</span>
                <span className="modal-stat-value">₹{formatIndian(stock.history?.[0] || stock.prevClose)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Trade Section */}
        {onExecuteTrade && (
          <div className="modal-trade-section">
            {!quickAction ? (
              <div className="modal-trade-buttons">
                <button className="modal-trade-btn buy" onClick={() => { setQuickAction('buy'); setQuickError(''); setQuickSuccess('') }}>
                  🟢 Buy {stock.symbol}
                </button>
                <button className="modal-trade-btn sell" onClick={() => { setQuickAction('sell'); setQuickError(''); setQuickSuccess('') }}>
                  🔴 Sell {stock.symbol}
                </button>
                {onGoToTrading && (
                  <button className="modal-trade-btn fo" onClick={onGoToTrading}>
                    📊 F&O Trading
                  </button>
                )}
              </div>
            ) : (
              <div className="modal-quick-trade">
                <div className="quick-trade-header">
                  <span className={`quick-trade-action ${quickAction}`}>
                    {quickAction === 'buy' ? '🟢 BUY' : '🔴 SELL'} {stock.symbol}
                  </span>
                  <button className="quick-trade-cancel" onClick={() => { setQuickAction(null); setQuickError('') }}>✕</button>
                </div>
                <div className="quick-trade-form">
                  <div className="quick-trade-input-group">
                    <label>Qty</label>
                    <input type="number" className="pf-input" value={quickQty}
                      onChange={e => setQuickQty(e.target.value)} placeholder="Quantity" min="1" autoFocus />
                  </div>
                  <div className="quick-trade-preview">
                    <span>₹{formatIndian(stock.price)} × {parseInt(quickQty) || 0}</span>
                    <span className="quick-trade-total">= ₹{formatIndian((parseInt(quickQty) || 0) * stock.price)}</span>
                  </div>
                  <button className={`trade-execute-btn ${quickAction}`} onClick={handleQuickTrade}>
                    {quickAction === 'buy' ? '🟢' : '🔴'} {quickAction.toUpperCase()}
                  </button>
                </div>
                {quickError && <div className="pf-error" style={{ marginTop: '8px' }}>{quickError}</div>}
              </div>
            )}
            {quickSuccess && <div className="trade-success" style={{ marginTop: '8px' }}>{quickSuccess}</div>}
          </div>
        )}
      </div>
    </div>
  )
}

