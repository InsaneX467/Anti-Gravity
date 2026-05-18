import { useState, useMemo, memo } from 'react'
import { formatIndian, formatVolume } from '../data/stockData'
import {
  generateExpiries, formatExpiry, formatExpiryShort,
  generateOptionChain, calcFuturesMargin, calcOptionCost,
  getLotSize, getFuturesPrice,
} from '../data/foData'

// Mini sparkline SVG for position cards
function PositionSparkline({ data, positive, entryPrice }) {
  if (!data || data.length < 2) return null
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const w = 120, h = 36
  const points = data.map((v, i) =>
    `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * (h - 4) - 2}`
  ).join(' ')
  const color = positive ? '#10b981' : '#ef4444'
  // Entry price line
  const entryY = h - ((entryPrice - min) / range) * (h - 4) - 2
  return (
    <svg className="position-sparkline" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <line x1="0" y1={entryY} x2={w} y2={entryY} stroke="rgba(99,102,241,0.4)" strokeWidth="1" strokeDasharray="3,3" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={w} cy={parseFloat(points.split(' ').pop().split(',')[1])} r="3" fill={color} />
    </svg>
  )
}

export default memo(function TradingPanel({
  stocks, wallet, positions, orderHistory,
  onExecuteTrade, onClosePosition, onSquareOffAll,
}) {
  const [segment, setSegment] = useState('cash')
  const [selectedSymbol, setSelectedSymbol] = useState('')
  const [action, setAction] = useState('buy')
  const [quantity, setQuantity] = useState('')
  const [numLots, setNumLots] = useState('1')
  const [optionType, setOptionType] = useState('CE')
  const [selectedStrike, setSelectedStrike] = useState(null)
  const [selectedExpiry, setSelectedExpiry] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [positionTab, setPositionTab] = useState('all')
  const [showHistory, setShowHistory] = useState(false)
  const [tradeError, setTradeError] = useState('')
  const [tradeSuccess, setTradeSuccess] = useState('')

  const expiries = useMemo(() => generateExpiries(4), [])
  const selectedStock = useMemo(() => stocks.find(s => s.symbol === selectedSymbol), [stocks, selectedSymbol])
  const lotSize = selectedSymbol ? getLotSize(selectedSymbol) : 0
  const daysToExpiry = expiries[selectedExpiry]
    ? Math.max(1, Math.ceil((expiries[selectedExpiry] - new Date()) / (1000 * 60 * 60 * 24))) : 7
  const futuresPrice = selectedStock ? getFuturesPrice(selectedStock.price, daysToExpiry) : 0

  const optionChain = useMemo(() => {
    if (!selectedStock || segment !== 'options') return []
    return generateOptionChain(selectedStock.price, daysToExpiry)
  }, [selectedStock?.price, segment, daysToExpiry])

  const filteredSearch = searchQuery.length > 0
    ? stocks.filter(s => s.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || s.name.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 8)
    : []

  const orderPreview = useMemo(() => {
    if (!selectedStock) return null
    if (segment === 'cash') {
      const qty = parseInt(quantity) || 0
      return { total: qty * selectedStock.price, qty, price: selectedStock.price }
    }
    if (segment === 'futures') {
      const lots = parseInt(numLots) || 0
      const margin = calcFuturesMargin(futuresPrice, lotSize, lots)
      return { total: futuresPrice * lotSize * lots, margin, lots, lotSize, price: futuresPrice }
    }
    if (segment === 'options' && selectedStrike) {
      const lots = parseInt(numLots) || 0
      const premium = optionType === 'CE' ? selectedStrike.callLTP : selectedStrike.putLTP
      const cost = calcOptionCost(premium, lotSize, lots, action === 'sell')
      return { total: premium * lotSize * lots, cost, lots, lotSize, premium, strike: selectedStrike.strike }
    }
    return null
  }, [selectedStock, segment, quantity, numLots, futuresPrice, lotSize, selectedStrike, optionType, action])

  const handleSelectStock = (symbol) => {
    setSelectedSymbol(symbol); setSearchQuery(''); setSearchOpen(false)
    setSelectedStrike(null); setTradeError(''); setTradeSuccess('')
  }

  const handleExecute = () => {
    setTradeError(''); setTradeSuccess('')
    if (!selectedStock) { setTradeError('Please select a stock'); return }
    let tradeData = { symbol: selectedSymbol, action, segment, timestamp: new Date().toISOString(),
      expiry: segment !== 'cash' ? expiries[selectedExpiry]?.toISOString() : null }

    if (segment === 'cash') {
      const qty = parseInt(quantity)
      if (!qty || qty <= 0) { setTradeError('Enter valid quantity'); return }
      const total = qty * selectedStock.price
      if (action === 'buy' && total > wallet.balance) { setTradeError(`Insufficient balance. Need ₹${formatIndian(total)}`); return }
      tradeData = { ...tradeData, qty, price: selectedStock.price, total }
    } else if (segment === 'futures') {
      const lots = parseInt(numLots)
      if (!lots || lots <= 0) { setTradeError('Enter valid lots'); return }
      const margin = calcFuturesMargin(futuresPrice, lotSize, lots)
      if (action === 'buy' && margin > wallet.balance) { setTradeError(`Insufficient margin. Need ₹${formatIndian(margin)}`); return }
      tradeData = { ...tradeData, lots, lotSize, price: futuresPrice, margin, totalQty: lots * lotSize }
    } else if (segment === 'options') {
      if (!selectedStrike) { setTradeError('Select a strike price'); return }
      const lots = parseInt(numLots)
      if (!lots || lots <= 0) { setTradeError('Enter valid lots'); return }
      const premium = optionType === 'CE' ? selectedStrike.callLTP : selectedStrike.putLTP
      const cost = calcOptionCost(premium, lotSize, lots, action === 'sell')
      if (action === 'buy' && cost > wallet.balance) { setTradeError(`Insufficient balance. Need ₹${formatIndian(cost)}`); return }
      tradeData = { ...tradeData, lots, lotSize, strike: selectedStrike.strike, optionType, premium, cost, totalQty: lots * lotSize }
    }
    onExecuteTrade(tradeData)
    setTradeSuccess(`${action.toUpperCase()} order executed for ${selectedSymbol}!`)
    setTimeout(() => setTradeSuccess(''), 3000)
    setQuantity(''); setNumLots('1')
  }

  const filteredPositions = useMemo(() => {
    if (positionTab === 'all') return positions
    return positions.filter(p => p.segment === positionTab)
  }, [positions, positionTab])

  // Compute unrealized P&L across all positions
  const unrealizedPnl = useMemo(() => {
    let total = 0
    positions.forEach(pos => {
      const stock = stocks.find(s => s.symbol === pos.symbol)
      const cp = stock ? stock.price : pos.price
      if (pos.segment === 'cash') {
        total += pos.action === 'buy' ? (cp - pos.price) * pos.qty : (pos.price - cp) * pos.qty
      } else if (pos.segment === 'futures') {
        total += pos.action === 'buy' ? (cp - pos.price) * pos.totalQty : (pos.price - cp) * pos.totalQty
      } else if (pos.segment === 'options') {
        const pc = (cp - pos.price) * (pos.optionType === 'CE' ? 0.4 : -0.4)
        const curPrem = Math.max(0.05, pos.premium + pc)
        total += pos.action === 'buy' ? (curPrem - pos.premium) * pos.totalQty : (pos.premium - curPrem) * pos.totalQty
      }
    })
    return total
  }, [positions, stocks])

  const totalPortfolioValue = wallet.balance + wallet.usedMargin + unrealizedPnl

  return (
    <div className="trading-panel">
      {/* Enhanced Wallet Bar */}
      <div className="wallet-bar">
        <div className="wallet-item wallet-item-primary">
          <span className="wallet-label">💰 Portfolio Value</span>
          <span className="wallet-value wallet-value-lg">₹{formatIndian(totalPortfolioValue)}</span>
        </div>
        <div className="wallet-divider"></div>
        <div className="wallet-item">
          <span className="wallet-label">Available Cash</span>
          <span className="wallet-value">₹{formatIndian(wallet.balance)}</span>
        </div>
        <div className="wallet-item">
          <span className="wallet-label">Margin Used</span>
          <span className="wallet-value wallet-margin">₹{formatIndian(wallet.usedMargin)}</span>
        </div>
        <div className="wallet-item">
          <span className="wallet-label">Unrealized P&L</span>
          <span className={`wallet-value ${unrealizedPnl >= 0 ? 'positive-val' : 'negative-val'}`}>
            {unrealizedPnl >= 0 ? '▲' : '▼'} ₹{formatIndian(Math.abs(unrealizedPnl))}
          </span>
        </div>
        <div className="wallet-item">
          <span className="wallet-label">Realized P&L</span>
          <span className={`wallet-value ${wallet.realizedPnl >= 0 ? 'positive-val' : 'negative-val'}`}>
            {wallet.realizedPnl >= 0 ? '+' : ''}₹{formatIndian(Math.abs(wallet.realizedPnl))}
          </span>
        </div>
        <div className="wallet-actions">
          <button className="wallet-history-btn" onClick={() => setShowHistory(!showHistory)}>
            📋 {showHistory ? 'Hide' : ''} History ({orderHistory.length})
          </button>
          {positions.length > 0 && (
            <button className="wallet-squareoff-btn" onClick={onSquareOffAll}>⚡ Square Off All</button>
          )}
        </div>
      </div>

      {/* Order History */}
      {showHistory && (
        <div className="order-history-section glass-card">
          <div className="section-header">
            <h2>📋 Trade History</h2>
            <span className="watchlist-count">{orderHistory.length} trades</span>
          </div>
          {orderHistory.length === 0 ? (
            <div className="watchlist-empty">
              <div className="empty-icon">📊</div>
              <p>No trades yet</p><span>Execute your first trade to see it here</span>
            </div>
          ) : (
            <div className="table-wrapper" style={{ maxHeight: '250px' }}>
              <table className="stocks-table order-table">
                <thead><tr>
                  <th>Time</th><th>Symbol</th><th>Type</th><th>Side</th>
                  <th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Value</th>
                </tr></thead>
                <tbody>
                  {[...orderHistory].reverse().map((o, i) => (
                    <tr key={i} className={o.isClose ? 'order-close-row' : ''}>
                      <td style={{ fontSize: '0.7rem', whiteSpace: 'nowrap' }}>
                        {new Date(o.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td><span className="stock-symbol">{o.symbol}</span></td>
                      <td><span className={`trade-segment-badge segment-${o.segment}`}>
                        {o.segment === 'cash' ? 'EQ' : o.segment === 'futures' ? 'FUT' : `${o.optionType}`}
                      </span></td>
                      <td><span className={`trade-action-badge ${o.action}`}>{o.action.toUpperCase()}</span></td>
                      <td className="text-right" style={{ fontFamily: 'var(--font-mono)' }}>
                        {o.qty || (o.lots ? `${o.lots}L` : '-')}
                      </td>
                      <td className="text-right" style={{ fontFamily: 'var(--font-mono)' }}>₹{formatIndian(o.price || o.premium || 0)}</td>
                      <td className="text-right" style={{ fontFamily: 'var(--font-mono)' }}>₹{formatIndian(o.total || o.cost || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="trading-main">
        {/* Left: Trade Form */}
        <div className="trade-form glass-card">
          <div className="section-header"><h2>📊 Place Order</h2></div>

          <div className="segment-tabs">
            {[{k:'cash',l:'💰 Cash/Equity'},{k:'futures',l:'📈 Futures'},{k:'options',l:'🎯 Options'}].map(s => (
              <button key={s.k} className={`segment-tab ${segment === s.k ? 'active' : ''}`}
                onClick={() => { setSegment(s.k); setSelectedStrike(null); setTradeError('') }}>{s.l}</button>
            ))}
          </div>

          {/* Stock Selector */}
          <div className="trade-field">
            <label className="trade-label">Select Stock / Index</label>
            <div className="trade-stock-search">
              <input type="text" className="pf-input" placeholder="🔍 Type to search stocks..."
                value={selectedSymbol || searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setSelectedSymbol(''); setSearchOpen(true) }}
                onFocus={() => searchQuery && setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 200)} />
              {selectedSymbol && <button className="trade-clear-btn" onClick={() => { setSelectedSymbol(''); setSearchQuery('') }}>✕</button>}
              {searchOpen && filteredSearch.length > 0 && (
                <div className="trade-search-results">
                  {filteredSearch.map(s => (
                    <div key={s.symbol} className="trade-search-item" onClick={() => handleSelectStock(s.symbol)}>
                      <span className="stock-symbol">{s.symbol}</span>
                      <span className="stock-name">{s.name}</span>
                      <span className={`sr-price ${s.change >= 0 ? 'positive-val' : 'negative-val'}`}>₹{formatIndian(s.price)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {selectedStock && (<>
            {/* Price + Sparkline */}
            <div className="trade-price-display">
              <div className="trade-price-left">
                <span className="trade-current-price">₹{formatIndian(selectedStock.price)}</span>
                <span className={`trade-change ${selectedStock.change >= 0 ? 'positive-val' : 'negative-val'}`}>
                  {selectedStock.change >= 0 ? '▲' : '▼'} {selectedStock.change >= 0 ? '+' : ''}{selectedStock.pctChange.toFixed(2)}%
                </span>
              </div>
              <div className="trade-price-right">
                {segment !== 'cash' && <span className="trade-lot-info">Lot: {lotSize}</span>}
                <PositionSparkline data={selectedStock.history?.slice(-30)} positive={selectedStock.change >= 0} entryPrice={selectedStock.prevClose} />
              </div>
            </div>

            {/* Buy/Sell */}
            <div className="trade-action-toggle">
              <button className={`action-btn action-buy ${action === 'buy' ? 'active' : ''}`} onClick={() => setAction('buy')}>
                <span className="action-icon">▲</span> BUY
              </button>
              <button className={`action-btn action-sell ${action === 'sell' ? 'active' : ''}`} onClick={() => setAction('sell')}>
                <span className="action-icon">▼</span> SELL
              </button>
            </div>

            {/* Expiry (F&O) */}
            {segment !== 'cash' && (
              <div className="trade-field">
                <label className="trade-label">Expiry Date</label>
                <div className="expiry-tabs">
                  {expiries.map((exp, i) => (
                    <button key={i} className={`expiry-btn ${selectedExpiry === i ? 'active' : ''}`}
                      onClick={() => { setSelectedExpiry(i); setSelectedStrike(null) }}>{formatExpiryShort(exp)}</button>
                  ))}
                </div>
              </div>
            )}

            {/* Options */}
            {segment === 'options' && (<>
              <div className="trade-field">
                <label className="trade-label">Option Type</label>
                <div className="option-type-toggle">
                  <button className={`option-type-btn opt-call ${optionType === 'CE' ? 'active' : ''}`}
                    onClick={() => { setOptionType('CE'); setSelectedStrike(null) }}>📈 CALL (CE)</button>
                  <button className={`option-type-btn opt-put ${optionType === 'PE' ? 'active' : ''}`}
                    onClick={() => { setOptionType('PE'); setSelectedStrike(null) }}>📉 PUT (PE)</button>
                </div>
              </div>
              <div className="trade-field">
                <label className="trade-label">Strike Price</label>
                <div className="strike-selector">
                  {optionChain.map(row => (
                    <button key={row.strike}
                      className={`strike-btn ${selectedStrike?.strike === row.strike ? 'active' : ''} ${row.isATM ? 'atm' : ''} ${optionType === 'CE' ? (row.isITMCall ? 'itm' : '') : (row.isITMPut ? 'itm' : '')}`}
                      onClick={() => setSelectedStrike(row)}>
                      <span className="strike-val">{formatIndian(row.strike)}</span>
                      <span className="strike-premium">₹{optionType === 'CE' ? row.callLTP.toFixed(2) : row.putLTP.toFixed(2)}</span>
                      {row.isATM && <span className="strike-atm-badge">ATM</span>}
                    </button>
                  ))}
                </div>
              </div>
            </>)}

            {/* Quantity */}
            <div className="trade-field">
              <label className="trade-label">{segment === 'cash' ? 'Quantity (shares)' : 'Number of Lots'}</label>
              {segment === 'cash' ? (
                <input type="number" className="pf-input" placeholder="Enter quantity" value={quantity} onChange={e => setQuantity(e.target.value)} min="1" />
              ) : (
                <div className="lot-input-group">
                  <button className="lot-adjust" onClick={() => setNumLots(Math.max(1, (parseInt(numLots) || 1) - 1).toString())}>−</button>
                  <input type="number" className="pf-input lot-input" value={numLots} onChange={e => setNumLots(e.target.value)} min="1" />
                  <button className="lot-adjust" onClick={() => setNumLots(((parseInt(numLots) || 0) + 1).toString())}>+</button>
                  <span className="lot-qty-display">= {(parseInt(numLots) || 0) * lotSize} shares</span>
                </div>
              )}
            </div>

            {/* Order Preview */}
            {orderPreview && (
              <div className="order-preview">
                <div className="preview-row"><span>{segment === 'futures' ? 'Futures Price' : 'Market Price'}</span><span>₹{formatIndian(orderPreview.price || orderPreview.premium || 0)}</span></div>
                {segment === 'cash' && <div className="preview-row preview-total"><span>Order Value</span><span>₹{formatIndian(orderPreview.total)}</span></div>}
                {segment === 'futures' && (<>
                  <div className="preview-row"><span>Contract Value</span><span>₹{formatIndian(orderPreview.total)}</span></div>
                  <div className="preview-row preview-total"><span>Margin Required</span><span>₹{formatIndian(orderPreview.margin)}</span></div>
                </>)}
                {segment === 'options' && (<>
                  <div className="preview-row"><span>Strike</span><span>₹{formatIndian(orderPreview.strike)}</span></div>
                  <div className="preview-row preview-total"><span>{action === 'buy' ? 'Premium Cost' : 'Margin Required'}</span><span>₹{formatIndian(orderPreview.cost)}</span></div>
                </>)}
              </div>
            )}

            {tradeError && <div className="pf-error">{tradeError}</div>}
            {tradeSuccess && <div className="trade-success">{tradeSuccess}</div>}

            <button className={`trade-execute-btn ${action}`} onClick={handleExecute}>
              {action === 'buy' ? '🟢' : '🔴'} {action.toUpperCase()} {selectedSymbol}
              {segment === 'futures' ? ' FUT' : ''}
              {segment === 'options' ? ` ${selectedStrike ? formatIndian(selectedStrike.strike) : ''} ${optionType}` : ''}
            </button>
          </>)}
        </div>

        {/* Right: Positions with Charts */}
        <div className="positions-panel glass-card">
          <div className="section-header">
            <h2>📂 Holdings & Positions</h2>
            <span className="watchlist-count">{positions.length} active</span>
          </div>

          <div className="position-tabs">
            {[{key:'all',label:`All (${positions.length})`},{key:'cash',label:'Equity'},{key:'futures',label:'Futures'},{key:'options',label:'Options'}].map(t => (
              <button key={t.key} className={`filter-btn ${positionTab === t.key ? 'active' : ''}`}
                onClick={() => setPositionTab(t.key)}>{t.label}</button>
            ))}
          </div>

          <div className="positions-list">
            {filteredPositions.length === 0 ? (
              <div className="watchlist-empty">
                <div className="empty-icon">📊</div>
                <p>No open positions</p><span>Place a trade to see your holdings here</span>
              </div>
            ) : (
              filteredPositions.map((pos, i) => {
                const stock = stocks.find(s => s.symbol === pos.symbol)
                const currentPrice = stock ? stock.price : pos.price
                let pnl = 0, pnlPct = 0

                if (pos.segment === 'cash') {
                  const current = pos.qty * currentPrice, invested = pos.qty * pos.price
                  pnl = pos.action === 'buy' ? current - invested : invested - current
                  pnlPct = invested > 0 ? (pnl / invested) * 100 : 0
                } else if (pos.segment === 'futures') {
                  const cv = pos.totalQty * currentPrice, ev = pos.totalQty * pos.price
                  pnl = pos.action === 'buy' ? cv - ev : ev - cv
                  pnlPct = ev > 0 ? (pnl / pos.margin) * 100 : 0
                } else if (pos.segment === 'options') {
                  const pc = (currentPrice - pos.price) * (pos.optionType === 'CE' ? 0.4 : -0.4)
                  const cp = Math.max(0.05, pos.premium + pc)
                  pnl = pos.action === 'buy' ? (cp - pos.premium) * pos.totalQty : (pos.premium - cp) * pos.totalQty
                  pnlPct = pos.cost > 0 ? (pnl / pos.cost) * 100 : 0
                }
                const isPos = pnl >= 0

                return (
                  <div className={`position-card ${isPos ? 'pos-profit' : 'pos-loss'}`} key={`${pos.id || i}`}>
                    <div className="position-header">
                      <div className="position-info">
                        <span className="position-symbol">{pos.symbol}</span>
                        <span className={`trade-segment-badge segment-${pos.segment}`}>
                          {pos.segment === 'cash' ? 'EQ' : pos.segment === 'futures' ? 'FUT' : `${pos.strike ? formatIndian(pos.strike) : ''} ${pos.optionType}`}
                        </span>
                        <span className={`trade-action-badge ${pos.action}`}>{pos.action.toUpperCase()}</span>
                      </div>
                      <button className="position-close-btn" onClick={() => onClosePosition(pos.id || i)}>✕ Exit</button>
                    </div>

                    <div className="position-body">
                      <div className="position-metrics">
                        <div className="position-metric">
                          <span className="position-metric-label">{pos.segment === 'cash' ? 'Shares' : 'Lots'}</span>
                          <span className="position-metric-value">{pos.segment === 'cash' ? pos.qty : `${pos.lots} × ${pos.lotSize}`}</span>
                        </div>
                        <div className="position-metric">
                          <span className="position-metric-label">Entry ₹</span>
                          <span className="position-metric-value">{formatIndian(pos.price || pos.premium)}</span>
                        </div>
                        <div className="position-metric">
                          <span className="position-metric-label">Current ₹</span>
                          <span className="position-metric-value">{formatIndian(currentPrice)}</span>
                        </div>
                        <div className="position-metric position-metric-pnl">
                          <span className="position-metric-label">P&L</span>
                          <span className={`position-metric-value ${isPos ? 'positive-val' : 'negative-val'}`}>
                            {isPos ? '+' : ''}₹{formatIndian(Math.abs(pnl))}
                            <small> ({isPos ? '+' : ''}{pnlPct.toFixed(1)}%)</small>
                          </span>
                        </div>
                      </div>
                      {/* Sparkline chart with entry line */}
                      {stock?.history && (
                        <div className="position-chart">
                          <PositionSparkline data={stock.history.slice(-30)} positive={isPos} entryPrice={pos.price} />
                          <div className="position-chart-legend">
                            <span className="chart-legend-entry">--- Entry</span>
                            <span className={`chart-legend-current ${isPos ? 'positive-val' : 'negative-val'}`}>● Current</span>
                          </div>
                        </div>
                      )}
                    </div>
                    {pos.expiry && <div className="position-expiry">📅 Expiry: {formatExpiry(new Date(pos.expiry))}</div>}
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
})
