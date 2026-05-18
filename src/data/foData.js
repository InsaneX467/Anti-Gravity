// F&O (Futures & Options) Data Engine
// Simulated lot sizes, expiry dates, option chains, and margin calculations

// Lot sizes for stocks (NSE standard lot sizes, simplified)
export const STOCK_LOT_SIZES = {
  RELIANCE: 250,
  TCS: 150,
  HDFCBANK: 550,
  INFY: 300,
  ICICIBANK: 700,
  HINDUNILVR: 300,
  ITC: 1600,
  SBIN: 1500,
  BHARTIARTL: 475,
  KOTAKBANK: 400,
  LT: 150,
  AXISBANK: 600,
  WIPRO: 1500,
  ASIANPAINT: 200,
  MARUTI: 50,
  TATAMOTORS: 700,
  SUNPHARMA: 350,
  TITAN: 175,
  BAJFINANCE: 125,
  HCLTECH: 350,
  POWERGRID: 2700,
  NTPC: 1850,
  ULTRACEMCO: 50,
  TECHM: 400,
  ADANIENT: 250,
  TATASTEEL: 3000,
  ONGC: 3850,
  JSWSTEEL: 675,
  DRREDDY: 125,
  COALINDIA: 1400,
}

// Index lot sizes
export const INDEX_LOT_SIZES = {
  NIFTY50: 50,
  BANKNIFTY: 15,
  NIFTYIT: 25,
  SENSEX: 10,
}

// Generate next N expiry dates (Thursdays for NSE)
export function generateExpiries(count = 4) {
  const expiries = []
  const now = new Date()
  let d = new Date(now)

  // Find next Thursday
  while (d.getDay() !== 4) {
    d.setDate(d.getDate() + 1)
  }

  // If today is Thursday and past 3:30 PM, go to next
  if (d.toDateString() === now.toDateString()) {
    const cutoff = new Date(now)
    cutoff.setHours(15, 30, 0, 0)
    if (now > cutoff) d.setDate(d.getDate() + 7)
  }

  for (let i = 0; i < count; i++) {
    expiries.push(new Date(d))
    d = new Date(d)
    d.setDate(d.getDate() + 7)
  }

  return expiries
}

// Format expiry date
export function formatExpiry(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`
}

// Format short expiry
export function formatExpiryShort(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${date.getDate()} ${months[date.getMonth()]}`
}

// Simplified option premium calculator (approximates Black-Scholes)
function calcPremium(spot, strike, daysToExpiry, isCall, volatility = 0.2) {
  const T = Math.max(daysToExpiry / 365, 0.001)
  const r = 0.065 // Risk-free rate ~6.5%
  const sigma = volatility

  // Simplified intrinsic + time value approach
  const intrinsic = isCall
    ? Math.max(0, spot - strike)
    : Math.max(0, strike - spot)

  const timeValue = spot * sigma * Math.sqrt(T) * 0.4

  // Adjust for moneyness
  const moneyness = isCall ? (spot - strike) / spot : (strike - spot) / spot
  const moneynessMultiplier = Math.exp(-moneyness * moneyness * 10)

  const premium = intrinsic + timeValue * moneynessMultiplier
  return Math.max(0.05, parseFloat(premium.toFixed(2)))
}

// Generate option chain for a given spot price
export function generateOptionChain(spotPrice, daysToExpiry = 7) {
  const chain = []
  const strikeGap = spotPrice > 10000 ? 100 : spotPrice > 1000 ? 50 : spotPrice > 500 ? 10 : 5

  // Center around ATM strike
  const atmStrike = Math.round(spotPrice / strikeGap) * strikeGap
  const numStrikes = 10 // 10 above and 10 below ATM

  for (let i = -numStrikes; i <= numStrikes; i++) {
    const strike = atmStrike + i * strikeGap
    if (strike <= 0) continue

    const callPremium = calcPremium(spotPrice, strike, daysToExpiry, true)
    const putPremium = calcPremium(spotPrice, strike, daysToExpiry, false)

    // Simulated OI and volume
    const distFromATM = Math.abs(i)
    const oiMultiplier = Math.max(0.1, 1 - distFromATM * 0.08)

    chain.push({
      strike,
      callLTP: callPremium,
      callBid: parseFloat((callPremium * 0.98).toFixed(2)),
      callAsk: parseFloat((callPremium * 1.02).toFixed(2)),
      callOI: Math.floor((5000 + Math.random() * 15000) * oiMultiplier),
      callVolume: Math.floor((1000 + Math.random() * 8000) * oiMultiplier),
      callDelta: parseFloat((i <= 0 ? Math.min(0.99, 0.5 + distFromATM * 0.05) : Math.max(0.01, 0.5 - distFromATM * 0.05)).toFixed(2)),
      putLTP: putPremium,
      putBid: parseFloat((putPremium * 0.98).toFixed(2)),
      putAsk: parseFloat((putPremium * 1.02).toFixed(2)),
      putOI: Math.floor((5000 + Math.random() * 15000) * oiMultiplier),
      putVolume: Math.floor((1000 + Math.random() * 8000) * oiMultiplier),
      putDelta: parseFloat((i >= 0 ? Math.min(-0.01, -(0.5 + distFromATM * 0.05)) : Math.max(-0.99, -(0.5 - distFromATM * 0.05))).toFixed(2)),
      isATM: i === 0,
      isITMCall: strike < spotPrice,
      isITMPut: strike > spotPrice,
    })
  }

  return chain
}

// Calculate margin required for futures position
export function calcFuturesMargin(price, lotSize, numLots) {
  // SPAN margin is typically 12-15% for stocks, 9-12% for indices
  const marginPct = 0.12
  return parseFloat((price * lotSize * numLots * marginPct).toFixed(2))
}

// Calculate option margin (for selling) or premium (for buying)
export function calcOptionCost(premium, lotSize, numLots, isSelling) {
  if (isSelling) {
    // Selling options requires margin (similar to futures)
    return parseFloat((premium * lotSize * numLots * 3).toFixed(2)) // Approx margin
  }
  // Buying options only costs the premium
  return parseFloat((premium * lotSize * numLots).toFixed(2))
}

// Get lot size for a symbol
export function getLotSize(symbol) {
  return STOCK_LOT_SIZES[symbol] || INDEX_LOT_SIZES[symbol] || 100
}

// Generate a simulated futures price (slight premium/discount to spot)
export function getFuturesPrice(spotPrice, daysToExpiry) {
  const T = daysToExpiry / 365
  const r = 0.065
  // Futures = Spot × e^(r×T) — simplified
  const futuresPrice = spotPrice * (1 + r * T)
  // Add small random noise
  const noise = spotPrice * (Math.random() * 0.002 - 0.001)
  return parseFloat((futuresPrice + noise).toFixed(2))
}
