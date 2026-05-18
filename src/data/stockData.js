// Simulated Indian Stock Market Data Engine
// Provides realistic real-time data for NIFTY 50, SENSEX, Bank NIFTY and individual stocks

const STOCKS_DATA = [
  { symbol: 'RELIANCE', name: 'Reliance Industries', sector: 'Energy', basePrice: 2945.50, volume: 8500000 },
  { symbol: 'TCS', name: 'Tata Consultancy', sector: 'IT', basePrice: 3820.75, volume: 3200000 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank', sector: 'Banking', basePrice: 1685.30, volume: 7800000 },
  { symbol: 'INFY', name: 'Infosys', sector: 'IT', basePrice: 1542.60, volume: 5600000 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank', sector: 'Banking', basePrice: 1245.80, volume: 6900000 },
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever', sector: 'FMCG', basePrice: 2385.40, volume: 2100000 },
  { symbol: 'ITC', name: 'ITC Limited', sector: 'FMCG', basePrice: 465.25, volume: 12000000 },
  { symbol: 'SBIN', name: 'State Bank of India', sector: 'Banking', basePrice: 825.60, volume: 9200000 },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel', sector: 'Telecom', basePrice: 1580.90, volume: 4500000 },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', sector: 'Banking', basePrice: 1825.45, volume: 3800000 },
  { symbol: 'LT', name: 'Larsen & Toubro', sector: 'Infrastructure', basePrice: 3420.70, volume: 2800000 },
  { symbol: 'AXISBANK', name: 'Axis Bank', sector: 'Banking', basePrice: 1165.30, volume: 5400000 },
  { symbol: 'WIPRO', name: 'Wipro', sector: 'IT', basePrice: 485.60, volume: 6100000 },
  { symbol: 'ASIANPAINT', name: 'Asian Paints', sector: 'Consumer', basePrice: 2845.20, volume: 1900000 },
  { symbol: 'MARUTI', name: 'Maruti Suzuki', sector: 'Auto', basePrice: 12450.80, volume: 980000 },
  { symbol: 'TATAMOTORS', name: 'Tata Motors', sector: 'Auto', basePrice: 945.30, volume: 8700000 },
  { symbol: 'SUNPHARMA', name: 'Sun Pharma', sector: 'Pharma', basePrice: 1625.40, volume: 3400000 },
  { symbol: 'TITAN', name: 'Titan Company', sector: 'Consumer', basePrice: 3280.60, volume: 1800000 },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance', sector: 'Finance', basePrice: 6845.90, volume: 2200000 },
  { symbol: 'HCLTECH', name: 'HCL Technologies', sector: 'IT', basePrice: 1485.70, volume: 3900000 },
  { symbol: 'POWERGRID', name: 'Power Grid Corp', sector: 'Energy', basePrice: 305.40, volume: 7200000 },
  { symbol: 'NTPC', name: 'NTPC Limited', sector: 'Energy', basePrice: 385.60, volume: 8400000 },
  { symbol: 'ULTRACEMCO', name: 'UltraTech Cement', sector: 'Cement', basePrice: 9850.30, volume: 650000 },
  { symbol: 'TECHM', name: 'Tech Mahindra', sector: 'IT', basePrice: 1385.20, volume: 4200000 },
  { symbol: 'ADANIENT', name: 'Adani Enterprises', sector: 'Conglomerate', basePrice: 2680.40, volume: 5800000 },
  { symbol: 'TATASTEEL', name: 'Tata Steel', sector: 'Metal', basePrice: 165.80, volume: 15000000 },
  { symbol: 'ONGC', name: 'Oil & Natural Gas', sector: 'Energy', basePrice: 265.30, volume: 9800000 },
  { symbol: 'JSWSTEEL', name: 'JSW Steel', sector: 'Metal', basePrice: 885.60, volume: 4600000 },
  { symbol: 'DRREDDY', name: "Dr. Reddy's Labs", sector: 'Pharma', basePrice: 5620.40, volume: 1200000 },
  { symbol: 'COALINDIA', name: 'Coal India', sector: 'Mining', basePrice: 445.80, volume: 7500000 },
];

const INDICES = {
  nifty50: { name: 'NIFTY 50', baseValue: 24850.50, exchange: 'NSE' },
  sensex: { name: 'SENSEX', baseValue: 81520.30, exchange: 'BSE' },
  banknifty: { name: 'BANK NIFTY', baseValue: 53240.80, exchange: 'NSE' },
  niftyit: { name: 'NIFTY IT', baseValue: 38450.60, exchange: 'NSE' },
};

const SECTORS = [
  { name: 'Banking', key: 'banking' },
  { name: 'IT', key: 'it' },
  { name: 'Energy', key: 'energy' },
  { name: 'Pharma', key: 'pharma' },
  { name: 'Auto', key: 'auto' },
  { name: 'FMCG', key: 'fmcg' },
  { name: 'Metal', key: 'metal' },
  { name: 'Infra', key: 'infra' },
  { name: 'Realty', key: 'realty' },
  { name: 'Media', key: 'media' },
  { name: 'Cement', key: 'cement' },
  { name: 'Consumer', key: 'consumer' },
];

const NEWS_ITEMS = [
  { title: 'RBI keeps repo rate unchanged at 6.5%, GDP growth projected at 7.2%', time: '2 min ago', tag: 'Policy' },
  { title: 'Reliance Industries Q4 profit jumps 12% YoY to ₹19,299 crore', time: '15 min ago', tag: 'Earnings' },
  { title: 'FIIs turn net buyers, invest ₹3,200 crore in Indian equities', time: '32 min ago', tag: 'FII/DII' },
  { title: 'NIFTY IT index rallies 2.5% on strong US tech earnings', time: '45 min ago', tag: 'Sector' },
  { title: 'India\'s April manufacturing PMI at 58.2, signals strong expansion', time: '1 hr ago', tag: 'Economy' },
  { title: 'Tata Motors EV sales surge 45% in April 2026', time: '1.5 hr ago', tag: 'Auto' },
  { title: 'SEBI introduces new framework for algo trading by retail investors', time: '2 hr ago', tag: 'Regulation' },
  { title: 'Adani Group to invest ₹80,000 crore in green energy over 5 years', time: '3 hr ago', tag: 'Energy' },
];

// Generate random walk price history
function generatePriceHistory(basePrice, points = 78) {
  const history = [];
  let price = basePrice * (1 - 0.005 + Math.random() * 0.01);
  for (let i = 0; i < points; i++) {
    const change = price * (Math.random() * 0.004 - 0.002);
    price += change;
    history.push(price);
  }
  return history;
}

// Generate time labels for 1D chart (9:15 AM to ~3:30 PM)
function generateTimeLabels(count = 78) {
  const labels = [];
  let hour = 9, min = 15;
  for (let i = 0; i < count; i++) {
    labels.push(`${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`);
    min += 5;
    if (min >= 60) { min -= 60; hour++; }
  }
  return labels;
}

// Generate volume data
function generateVolumeData(count = 78) {
  return Array.from({ length: count }, () => Math.floor(Math.random() * 5000000 + 1000000));
}

// Simulate a small price tick
function tickPrice(currentPrice, volatility = 0.001) {
  const change = currentPrice * (Math.random() * volatility * 2 - volatility);
  return parseFloat((currentPrice + change).toFixed(2));
}

// Format number with commas (Indian numbering system)
function formatIndian(num) {
  const n = parseFloat(num);
  if (isNaN(n)) return '--';
  const parts = n.toFixed(2).split('.');
  let intPart = parts[0];
  const decPart = parts[1];
  const isNeg = intPart.startsWith('-');
  if (isNeg) intPart = intPart.slice(1);
  
  if (intPart.length > 3) {
    const last3 = intPart.slice(-3);
    const remaining = intPart.slice(0, -3);
    const formatted = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    intPart = formatted + ',' + last3;
  }
  return (isNeg ? '-' : '') + intPart + '.' + decPart;
}

// Format large volume numbers
function formatVolume(vol) {
  if (vol >= 10000000) return (vol / 10000000).toFixed(2) + ' Cr';
  if (vol >= 100000) return (vol / 100000).toFixed(2) + ' L';
  if (vol >= 1000) return (vol / 1000).toFixed(1) + ' K';
  return vol.toString();
}

// Generate OHLC candlestick data
function generateOHLC(basePrice, points = 78) {
  const candles = [];
  let price = basePrice * (1 - 0.005 + Math.random() * 0.01);
  for (let i = 0; i < points; i++) {
    const open = price;
    const volatility = price * 0.003;
    const close = open + (Math.random() * volatility * 2 - volatility);
    const high = Math.max(open, close) + Math.random() * volatility * 0.8;
    const low = Math.min(open, close) - Math.random() * volatility * 0.8;
    candles.push({
      o: parseFloat(open.toFixed(2)),
      h: parseFloat(high.toFixed(2)),
      l: parseFloat(low.toFixed(2)),
      c: parseFloat(close.toFixed(2)),
    });
    price = close;
  }
  return candles;
}

// Generate timeframe-specific data (labels, history, ohlc, volume)
function generateTimeframeData(basePrice, timeframe) {
  let points, volatility, labels;

  switch (timeframe) {
    case '1W': {
      points = 65; // 5 days × 13 hourly candles
      volatility = 0.004;
      labels = [];
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
      for (const day of days) {
        for (let h = 9; h <= 15; h++) {
          labels.push(`${day} ${h.toString().padStart(2, '0')}:00`);
          if (labels.length >= points) break;
        }
        if (labels.length >= points) break;
      }
      break;
    }
    case '1M': {
      points = 22; // ~22 trading days in a month
      volatility = 0.012;
      labels = [];
      const now = new Date();
      for (let i = points - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        labels.push(`${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`);
      }
      break;
    }
    case '3M': {
      points = 66; // ~66 trading days in 3 months
      volatility = 0.012;
      labels = [];
      const now3 = new Date();
      for (let i = points - 1; i >= 0; i--) {
        const d = new Date(now3);
        d.setDate(d.getDate() - i * 1.4); // spread over ~90 days
        labels.push(`${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`);
      }
      break;
    }
    case '1Y': {
      points = 52; // weekly candles for 1 year
      volatility = 0.025;
      labels = [];
      const now1y = new Date();
      for (let i = points - 1; i >= 0; i--) {
        const d = new Date(now1y);
        d.setDate(d.getDate() - i * 7);
        labels.push(`${d.toLocaleString('en', { month: 'short' })} '${String(d.getFullYear()).slice(2)}`);
      }
      break;
    }
    case '1D':
    default: {
      points = 78;
      volatility = 0.003;
      labels = generateTimeLabels(points);
      break;
    }
  }

  return {
    labels,
    history: generatePriceHistory(basePrice, points),
    ohlc: generateOHLC(basePrice, points),
    volume: generateVolumeData(points),
  };
}

export {
  STOCKS_DATA,
  INDICES,
  SECTORS,
  NEWS_ITEMS,
  generatePriceHistory,
  generateTimeLabels,
  generateVolumeData,
  generateOHLC,
  generateTimeframeData,
  tickPrice,
  formatIndian,
  formatVolume,
};
