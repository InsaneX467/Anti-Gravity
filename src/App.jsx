import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import {
  STOCKS_DATA, INDICES, SECTORS, NEWS_ITEMS,
  generatePriceHistory, generateTimeLabels, generateVolumeData,
  generateOHLC, tickPrice, formatIndian,
} from './data/stockData'
import IndexCard from './components/IndexCard'
import MainChart from './components/MainChart'
import StocksTable from './components/StocksTable'
import MarketBreadth from './components/MarketBreadth'
import SectorHeatmap from './components/SectorHeatmap'
import TopMovers from './components/TopMovers'
import NewsFeed from './components/NewsFeed'
import TickerStrip from './components/TickerStrip'
import Watchlist from './components/Watchlist'
import PortfolioTracker from './components/PortfolioTracker'
import StockDetailModal from './components/StockDetailModal'
import TradingPanel from './components/TradingPanel'

function App() {
  const [stocks, setStocks] = useState(() =>
    STOCKS_DATA.map(s => {
      const change = s.basePrice * (Math.random() * 0.06 - 0.03);
      const price = parseFloat((s.basePrice + change).toFixed(2));
      const pctChange = ((price - s.basePrice) / s.basePrice) * 100;
      return {
        ...s, price, prevClose: s.basePrice,
        change: parseFloat(change.toFixed(2)),
        pctChange: parseFloat(pctChange.toFixed(2)),
        volume: s.volume + Math.floor(Math.random() * 2000000),
        history: generatePriceHistory(s.basePrice),
      };
    })
  );

  const [indices, setIndices] = useState(() => {
    const result = {};
    Object.entries(INDICES).forEach(([key, idx]) => {
      const change = idx.baseValue * (Math.random() * 0.02 - 0.01);
      const value = parseFloat((idx.baseValue + change).toFixed(2));
      result[key] = {
        ...idx, value, prevClose: idx.baseValue,
        change: parseFloat(change.toFixed(2)),
        pctChange: parseFloat(((change / idx.baseValue) * 100).toFixed(2)),
        history: generatePriceHistory(idx.baseValue),
        ohlc: generateOHLC(idx.baseValue),
      };
    });
    return result;
  });

  const [sectorPerf, setSectorPerf] = useState(() =>
    SECTORS.map(s => ({ ...s, change: parseFloat((Math.random() * 6 - 3).toFixed(2)) }))
  );

  const [activeIndex, setActiveIndex] = useState('nifty50');
  const [chartTimeframe, setChartTimeframe] = useState('1D');
  const [chartType, setChartType] = useState('area');
  const [tableFilter, setTableFilter] = useState('all');
  const [moverType, setMoverType] = useState('gainers');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [watchlist, setWatchlist] = useState(() => {
    try {
      const saved = localStorage.getItem('sp-watchlist');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch { /* ignore */ }
    return ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK'];
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedStock, setSelectedStock] = useState(null);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('sp-theme') || 'dark';
    } catch { return 'dark'; }
  });

  // Virtual wallet state
  const [wallet, setWallet] = useState(() => {
    try {
      const saved = localStorage.getItem('sp-wallet');
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return { balance: 1000000, usedMargin: 0, realizedPnl: 0 };
  });

  // Trading positions
  const [positions, setPositions] = useState(() => {
    try {
      const saved = localStorage.getItem('sp-positions');
      if (saved) { const p = JSON.parse(saved); if (Array.isArray(p)) return p; }
    } catch { /* ignore */ }
    return [];
  });

  // Order history
  const [orderHistory, setOrderHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('sp-orders');
      if (saved) { const o = JSON.parse(saved); if (Array.isArray(o)) return o; }
    } catch { /* ignore */ }
    return [];
  });

  // Apply theme to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sp-theme', theme);
  }, [theme]);

  // Persist trading data
  useEffect(() => { localStorage.setItem('sp-wallet', JSON.stringify(wallet)); }, [wallet]);
  useEffect(() => { localStorage.setItem('sp-positions', JSON.stringify(positions)); }, [positions]);
  useEffect(() => { localStorage.setItem('sp-orders', JSON.stringify(orderHistory)); }, [orderHistory]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  }, []);

  // Trade execution
  const executeTrade = useCallback((trade) => {
    const id = Date.now() + Math.random();
    const position = { ...trade, id };

    // Deduct from wallet
    setWallet(prev => {
      const cost = trade.segment === 'cash' ? trade.total
        : trade.segment === 'futures' ? trade.margin
        : trade.cost;
      return {
        ...prev,
        balance: prev.balance - (trade.action === 'buy' ? cost : 0),
        usedMargin: prev.usedMargin + (trade.segment !== 'cash' ? (trade.margin || trade.cost || 0) : 0),
      };
    });

    setPositions(prev => [...prev, position]);
    setOrderHistory(prev => [...prev, { ...trade, id }]);
  }, []);

  // Close a single position
  const closePosition = useCallback((posId) => {
    setPositions(prev => {
      const pos = prev.find(p => p.id === posId);
      if (!pos) return prev;

      // Calculate P&L
      const stock = stocks.find(s => s.symbol === pos.symbol);
      const currentPrice = stock ? stock.price : pos.price;
      let pnl = 0;

      if (pos.segment === 'cash') {
        const current = pos.qty * currentPrice;
        const invested = pos.qty * pos.price;
        pnl = pos.action === 'buy' ? current - invested : invested - current;
      } else if (pos.segment === 'futures') {
        const currentVal = pos.totalQty * currentPrice;
        const entryVal = pos.totalQty * pos.price;
        pnl = pos.action === 'buy' ? currentVal - entryVal : entryVal - currentVal;
      } else if (pos.segment === 'options') {
        const premiumChange = (currentPrice - pos.price) * (pos.optionType === 'CE' ? 0.4 : -0.4);
        const currentPremium = Math.max(0.05, pos.premium + premiumChange);
        pnl = pos.action === 'buy'
          ? (currentPremium - pos.premium) * pos.totalQty
          : (pos.premium - currentPremium) * pos.totalQty;
      }

      // Return funds + P&L to wallet
      setWallet(w => {
        const returnAmt = pos.segment === 'cash' ? pos.total
          : pos.segment === 'futures' ? pos.margin
          : pos.cost;
        return {
          balance: w.balance + (pos.action === 'buy' ? returnAmt : 0) + pnl,
          usedMargin: Math.max(0, w.usedMargin - (pos.segment !== 'cash' ? (pos.margin || pos.cost || 0) : 0)),
          realizedPnl: w.realizedPnl + pnl,
        };
      });

      // Add close order to history
      setOrderHistory(h => [...h, {
        ...pos,
        action: pos.action === 'buy' ? 'sell' : 'buy',
        timestamp: new Date().toISOString(),
        price: currentPrice,
        pnl,
        isClose: true,
      }]);

      return prev.filter(p => p.id !== posId);
    });
  }, [stocks]);

  // Square off all positions
  const squareOffAll = useCallback(() => {
    positions.forEach(pos => closePosition(pos.id));
  }, [positions, closePosition]);

  const timeLabels = useRef(generateTimeLabels());
  const volumeData = useRef(generateVolumeData());

  const toggleWatchlist = useCallback((symbol) => {
    setWatchlist(prev =>
      prev.includes(symbol) ? prev.filter(s => s !== symbol) : [...prev, symbol]
    );
  }, []);

  // Persist watchlist to localStorage
  useEffect(() => {
    localStorage.setItem('sp-watchlist', JSON.stringify(watchlist));
  }, [watchlist]);

  // Real-time tick
  useEffect(() => {
    const interval = setInterval(() => {
      setStocks(prev => prev.map(s => {
        const newPrice = tickPrice(s.price, 0.0015);
        const change = parseFloat((newPrice - s.prevClose).toFixed(2));
        const pctChange = parseFloat(((change / s.prevClose) * 100).toFixed(2));
        const newHistory = [...s.history.slice(1), newPrice];
        return { ...s, price: newPrice, change, pctChange, history: newHistory };
      }));
      setIndices(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(key => {
          const newVal = tickPrice(updated[key].value, 0.0008);
          const change = parseFloat((newVal - updated[key].prevClose).toFixed(2));
          const pctChange = parseFloat(((change / updated[key].prevClose) * 100).toFixed(2));
          const newHistory = [...updated[key].history.slice(1), newVal];
          // Update last OHLC candle
          const ohlc = [...updated[key].ohlc];
          const last = { ...ohlc[ohlc.length - 1] };
          last.c = newVal;
          last.h = Math.max(last.h, newVal);
          last.l = Math.min(last.l, newVal);
          ohlc[ohlc.length - 1] = last;
          updated[key] = { ...updated[key], value: newVal, change, pctChange, history: newHistory, ohlc };
        });
        return updated;
      });
      setSectorPerf(prev => prev.map(s => ({
        ...s, change: parseFloat((s.change + (Math.random() * 0.1 - 0.05)).toFixed(2)),
      })));
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('searchInput')?.focus();
      }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const filteredStocks = useMemo(() => {
    let list = [...stocks];
    if (tableFilter === 'gainers') list = list.filter(s => s.change > 0).sort((a, b) => b.pctChange - a.pctChange);
    else if (tableFilter === 'losers') list = list.filter(s => s.change < 0).sort((a, b) => a.pctChange - b.pctChange);
    else if (tableFilter === 'volume') list = list.sort((a, b) => b.volume - a.volume);
    return list;
  }, [stocks, tableFilter]);

  const searchResults = searchQuery.length > 0
    ? stocks.filter(s =>
        s.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 8)
    : [];

  const advancers = stocks.filter(s => s.change > 0).length;
  const decliners = stocks.filter(s => s.change < 0).length;
  const unchanged = stocks.length - advancers - decliners;
  const topGainers = [...stocks].sort((a, b) => b.pctChange - a.pctChange).slice(0, 5);
  const topLosers = [...stocks].sort((a, b) => a.pctChange - b.pctChange).slice(0, 5);
  const activeIdx = indices[activeIndex];
  const timeStr = currentTime.toLocaleTimeString('en-IN', { hour12: false });

  // Dynamic market status (IST: Mon-Fri 9:15 AM - 3:30 PM)
  const isMarketOpen = useMemo(() => {
    const day = currentTime.getDay();
    if (day === 0 || day === 6) return false;
    const t = currentTime.getHours() * 60 + currentTime.getMinutes();
    return t >= 555 && t <= 930; // 9:15 to 15:30
  }, [currentTime]);

  return (
    <>
      <div className="ambient-bg">
        <div className="ambient-orb orb-1"></div>
        <div className="ambient-orb orb-2"></div>
        <div className="ambient-orb orb-3"></div>
      </div>

      {/* Top Nav */}
      <nav className="top-nav">
        <div className="nav-left">
          <div className="logo">
            <div className="logo-icon">📈</div>
            <div className="logo-text">
              <span className="logo-name">StockPulse</span>
              <span className="logo-tag">INDIA</span>
            </div>
          </div>
          {/* Tab Navigation */}
          <div className="nav-tabs">
            <button className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}>Dashboard</button>
            <button className={`nav-tab ${activeTab === 'trading' ? 'active' : ''}`}
              onClick={() => setActiveTab('trading')}>📊 Trading</button>
            <button className={`nav-tab ${activeTab === 'watchlist' ? 'active' : ''}`}
              onClick={() => setActiveTab('watchlist')}>⭐ Watchlist</button>
            <button className={`nav-tab ${activeTab === 'portfolio' ? 'active' : ''}`}
              onClick={() => setActiveTab('portfolio')}>💼 Portfolio</button>
          </div>
        </div>
        <div className="nav-center">
          <div className={`search-container ${searchOpen ? 'active' : ''}`}>
            <span className="search-icon">🔍</span>
            <input id="searchInput" type="text" placeholder="Search stocks... (e.g. RELIANCE, TCS)"
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setSearchOpen(true); }}
              onFocus={() => searchQuery && setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 200)}
              autoComplete="off" />
            <kbd className="search-kbd">Ctrl+K</kbd>
            {searchOpen && searchResults.length > 0 && (
              <div className="search-results active">
                {searchResults.map(s => (
                  <div key={s.symbol} className="search-result-item"
                    onClick={() => {
                      if (!watchlist.includes(s.symbol)) toggleWatchlist(s.symbol);
                      setActiveTab('watchlist');
                      setSearchQuery(''); setSearchOpen(false);
                    }}>
                    <div>
                      <div className="sr-symbol">{s.symbol}</div>
                      <div className="sr-name">{s.name}</div>
                    </div>
                    <div className={`sr-price ${s.change >= 0 ? 'positive-val' : 'negative-val'}`}>
                      ₹{formatIndian(s.price)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="nav-right">
          <div className="nav-wallet" onClick={() => setActiveTab('trading')} title="Virtual Balance">
            <span className="nav-wallet-icon">💰</span>
            <span className="nav-wallet-bal">₹{formatIndian(wallet.balance)}</span>
          </div>
          <div className={`market-status ${isMarketOpen ? '' : 'closed'}`}>
            <div className="status-dot"></div>
            <span className="status-text">{isMarketOpen ? 'Market Open' : 'Market Closed'}</span>
          </div>
          <div className="nav-time">{timeStr}</div>
          <button className="theme-toggle" onClick={toggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} aria-label="Toggle theme">
            <div className="theme-toggle-thumb">
              {theme === 'dark' ? '🌙' : '☀️'}
            </div>
          </button>
        </div>
      </nav>

      <TickerStrip stocks={stocks} />

      <main className="dashboard">
        {/* Index Cards - always visible */}
        <section className="indices-row">
          {Object.entries(indices).map(([key, idx]) => (
            <IndexCard key={key} indexKey={key} data={idx}
              active={activeIndex === key} onClick={() => setActiveIndex(key)} />
          ))}
        </section>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="main-grid">
            <div className="grid-left">
              <MainChart activeIdx={activeIdx} timeLabels={timeLabels.current}
                volumeData={volumeData.current} chartTimeframe={chartTimeframe}
                setChartTimeframe={setChartTimeframe} chartType={chartType}
                setChartType={setChartType} />
              <StocksTable stocks={filteredStocks} tableFilter={tableFilter}
                setTableFilter={setTableFilter} watchlist={watchlist}
                toggleWatchlist={toggleWatchlist}
                onStockClick={(s) => setSelectedStock(s)} />
            </div>
            <div className="grid-right">
              <MarketBreadth advancers={advancers} decliners={decliners}
                unchanged={unchanged} total={stocks.length} />
              <SectorHeatmap sectors={sectorPerf} />
              <TopMovers gainers={topGainers} losers={topLosers}
                moverType={moverType} setMoverType={setMoverType} />
              <NewsFeed news={NEWS_ITEMS} />
            </div>
          </div>
        )}

        {/* Trading Tab */}
        {activeTab === 'trading' && (
          <TradingPanel
            stocks={stocks}
            wallet={wallet}
            positions={positions}
            orderHistory={orderHistory}
            onExecuteTrade={executeTrade}
            onClosePosition={closePosition}
            onSquareOffAll={squareOffAll}
          />
        )}

        {/* Watchlist Tab */}
        {activeTab === 'watchlist' && (
          <div className="tab-content-full">
            <Watchlist stocks={stocks} watchlist={watchlist} toggleWatchlist={toggleWatchlist} />
            <div className="watchlist-add-section glass-card">
              <div className="section-header">
                <h2>📋 All Stocks — Click ⭐ to Add</h2>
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
                    </tr>
                  </thead>
                  <tbody>
                    {stocks.map(s => {
                      const isPos = s.change >= 0;
                      const inWL = watchlist.includes(s.symbol);
                      return (
                        <tr key={s.symbol}>
                          <td>
                            <button className={`watchlist-star-btn ${inWL ? 'active' : ''}`}
                              onClick={() => toggleWatchlist(s.symbol)}>
                              {inWL ? '★' : '☆'}
                            </button>
                          </td>
                          <td><span className="stock-symbol">{s.symbol}</span></td>
                          <td><span className="stock-name">{s.name}</span></td>
                          <td className="text-right"><span className="stock-ltp">₹{formatIndian(s.price)}</span></td>
                          <td className="text-right">
                            <span className={isPos ? 'positive-val' : 'negative-val'}>
                              {isPos ? '+' : ''}{s.change.toFixed(2)}
                            </span>
                          </td>
                          <td className="text-right">
                            <span className={isPos ? 'positive-val' : 'negative-val'}>
                              {isPos ? '+' : ''}{s.pctChange.toFixed(2)}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Portfolio Tab */}
        {activeTab === 'portfolio' && (
          <div className="tab-content-full">
            <PortfolioTracker stocks={stocks} />
          </div>
        )}
      </main>

      <footer className="dashboard-footer">
        <div className="footer-left">
          <span>StockPulse India © 2026</span>
          <span className="footer-sep">|</span>
          <span>Data is simulated for demonstration</span>
        </div>
        <div className="footer-right">
          <span>Last updated: {timeStr}</span>
        </div>
      </footer>

      {selectedStock && (
        <StockDetailModal
          stock={selectedStock}
          onClose={() => setSelectedStock(null)}
          watchlist={watchlist}
          toggleWatchlist={toggleWatchlist}
          wallet={wallet}
          onExecuteTrade={executeTrade}
          onGoToTrading={() => { setSelectedStock(null); setActiveTab('trading'); }}
        />
      )}
    </>
  );
}

export default App;
