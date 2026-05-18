import { useEffect, useRef, useMemo } from 'react'
import { Chart } from 'chart.js/auto'
import { formatIndian, generateTimeframeData } from '../data/stockData'

// Custom candlestick plugin for Chart.js
const candlestickPlugin = {
  id: 'candlestick',
  beforeDatasetsDraw(chart) {
    const dataset = chart.data.datasets[0]
    if (!dataset?.ohlcData) return

    const { ctx } = chart
    const meta = chart.getDatasetMeta(0)
    const yScale = chart.scales.y
    const ohlc = dataset.ohlcData

    ctx.save()
    meta.data.forEach((point, i) => {
      if (!ohlc[i]) return
      const { o, h, l, c } = ohlc[i]
      const x = point.x
      const barWidth = Math.max(4, Math.min(16, (chart.chartArea.width / ohlc.length) * 0.6))
      const isGreen = c >= o

      const yOpen = yScale.getPixelForValue(o)
      const yClose = yScale.getPixelForValue(c)
      const yHigh = yScale.getPixelForValue(h)
      const yLow = yScale.getPixelForValue(l)

      // Wick (shadow line)
      ctx.beginPath()
      ctx.strokeStyle = isGreen ? '#10b981' : '#ef4444'
      ctx.lineWidth = 1.5
      ctx.moveTo(x, yHigh)
      ctx.lineTo(x, yLow)
      ctx.stroke()

      // Body
      ctx.fillStyle = isGreen ? 'rgba(16,185,129,0.85)' : 'rgba(239,68,68,0.85)'
      const bodyTop = Math.min(yOpen, yClose)
      const bodyHeight = Math.max(Math.abs(yClose - yOpen), 1)
      ctx.fillRect(x - barWidth / 2, bodyTop, barWidth, bodyHeight)

      // Body border for definition
      ctx.strokeStyle = isGreen ? '#10b981' : '#ef4444'
      ctx.lineWidth = 0.5
      ctx.strokeRect(x - barWidth / 2, bodyTop, barWidth, bodyHeight)
    })
    ctx.restore()
  }
}

export default function MainChart({ activeIdx, timeLabels, volumeData, chartTimeframe, setChartTimeframe, chartType, setChartType }) {
  const mainRef = useRef(null)
  const volRef = useRef(null)
  const mainChart = useRef(null)
  const volChart = useRef(null)
  const prevChartType = useRef(null)
  const prevTimeframe = useRef(null)
  // Cache generated timeframe data so it doesn't regenerate every tick
  const timeframeDataCache = useRef({})

  // Generate timeframe-specific data, cached per timeframe + index value
  const tfData = useMemo(() => {
    if (!activeIdx) return null
    if (chartTimeframe === '1D') {
      // Use live data for 1D
      return {
        labels: timeLabels.slice(0, activeIdx.history.length),
        history: activeIdx.history,
        ohlc: activeIdx.ohlc,
        volume: volumeData,
      }
    }
    // For other timeframes, generate once and cache
    const cacheKey = `${chartTimeframe}`
    if (!timeframeDataCache.current[cacheKey]) {
      timeframeDataCache.current[cacheKey] = generateTimeframeData(activeIdx.value, chartTimeframe)
    }
    return timeframeDataCache.current[cacheKey]
  }, [chartTimeframe, activeIdx?.value, activeIdx?.history, activeIdx?.ohlc, timeLabels, volumeData])

  // Clear cache when active index changes significantly
  useEffect(() => {
    timeframeDataCache.current = {}
  }, [activeIdx?.name])

  // Cleanup on unmount only
  useEffect(() => {
    return () => {
      mainChart.current?.destroy()
      mainChart.current = null
      volChart.current?.destroy()
      volChart.current = null
    }
  }, [])

  useEffect(() => {
    if (!mainRef.current || !tfData) return

    const isPositive = activeIdx.change >= 0
    const lineColor = isPositive ? '#10b981' : '#ef4444'
    const labels = tfData.labels
    const typeChanged = prevChartType.current !== chartType
    const timeframeChanged = prevTimeframe.current !== chartTimeframe

    // In-place update if chart exists and type/timeframe hasn't changed
    if (mainChart.current && !typeChanged && !timeframeChanged) {
      if (chartType === 'candle' && tfData.ohlc) {
        const ds = mainChart.current.data.datasets[0]
        ds.data = tfData.ohlc.map(c => c.c)
        ds.ohlcData = tfData.ohlc
        mainChart.current.data.labels = labels

        // Update y-axis to include full OHLC range
        const allHighs = tfData.ohlc.map(c => c.h)
        const allLows = tfData.ohlc.map(c => c.l)
        const minVal = Math.min(...allLows)
        const maxVal = Math.max(...allHighs)
        const padding = (maxVal - minVal) * 0.1
        mainChart.current.options.scales.y.min = minVal - padding
        mainChart.current.options.scales.y.max = maxVal + padding
      } else {
        const ctx = mainRef.current.getContext('2d')
        const gradient = ctx.createLinearGradient(0, 0, 0, 280)
        gradient.addColorStop(0, isPositive ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)')
        gradient.addColorStop(1, 'rgba(0,0,0,0)')
        const ds = mainChart.current.data.datasets[0]
        ds.data = tfData.history
        ds.borderColor = lineColor
        ds.backgroundColor = gradient
        mainChart.current.data.labels = labels
        // Reset y-axis to auto for area chart
        delete mainChart.current.options.scales.y.min
        delete mainChart.current.options.scales.y.max
      }
      mainChart.current.update('none')

      // Update volume chart in place too
      if (volChart.current) {
        volChart.current.data.labels = labels.slice(0, tfData.volume.length)
        volChart.current.data.datasets[0].data = tfData.volume
        volChart.current.update('none')
      }
      return
    }

    // Destroy existing charts when type or timeframe changes
    if (mainChart.current) { mainChart.current.destroy(); mainChart.current = null }
    if (volChart.current) { volChart.current.destroy(); volChart.current = null }
    prevChartType.current = chartType
    prevTimeframe.current = chartTimeframe

    const ctx = mainRef.current.getContext('2d')

    if (chartType === 'candle' && tfData.ohlc) {
      // Compute proper y-axis range from OHLC data
      const allHighs = tfData.ohlc.map(c => c.h)
      const allLows = tfData.ohlc.map(c => c.l)
      const minVal = Math.min(...allLows)
      const maxVal = Math.max(...allHighs)
      const padding = (maxVal - minVal) * 0.1

      // Candlestick chart
      mainChart.current = new Chart(ctx, {
        type: 'line',
        plugins: [candlestickPlugin],
        data: {
          labels,
          datasets: [{
            data: tfData.ohlc.map(c => c.c),
            ohlcData: tfData.ohlc,
            borderColor: 'transparent',
            borderWidth: 0,
            pointRadius: 0,
            fill: false,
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
                title: (items) => items[0]?.label || '',
                label: (item) => {
                  const d = tfData.ohlc[item.dataIndex]
                  if (!d) return ''
                  return [
                    `O: ₹${formatIndian(d.o)}`,
                    `H: ₹${formatIndian(d.h)}`,
                    `L: ₹${formatIndian(d.l)}`,
                    `C: ₹${formatIndian(d.c)}`,
                  ]
                },
              },
            },
          },
          scales: {
            x: {
              grid: { color: 'rgba(51,65,85,0.15)', drawBorder: false },
              ticks: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' }, maxTicksLimit: 10 },
            },
            y: {
              position: 'right',
              min: minVal - padding,
              max: maxVal + padding,
              grid: { color: 'rgba(51,65,85,0.15)', drawBorder: false },
              ticks: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' }, callback: v => formatIndian(v) },
            },
          },
          animation: { duration: 0 },
        },
      })
    } else {
      // Area chart
      const gradient = ctx.createLinearGradient(0, 0, 0, 280)
      gradient.addColorStop(0, isPositive ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)')
      gradient.addColorStop(1, 'rgba(0,0,0,0)')

      mainChart.current = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            data: tfData.history,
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
                title: (items) => items[0]?.label || '',
                label: (item) => `₹ ${formatIndian(item.raw)}`,
              },
            },
          },
          scales: {
            x: {
              grid: { color: 'rgba(51,65,85,0.15)', drawBorder: false },
              ticks: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' }, maxTicksLimit: 10 },
            },
            y: {
              position: 'right',
              grid: { color: 'rgba(51,65,85,0.15)', drawBorder: false },
              ticks: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' }, callback: v => formatIndian(v) },
            },
          },
          animation: { duration: 0 },
        },
      })
    }

    // Volume chart
    if (volRef.current) {
      const vCtx = volRef.current.getContext('2d')
      volChart.current = new Chart(vCtx, {
        type: 'bar',
        data: {
          labels: labels.slice(0, tfData.volume.length),
          datasets: [{
            data: tfData.volume,
            backgroundColor: 'rgba(99,102,241,0.2)',
            borderColor: 'rgba(99,102,241,0.4)',
            borderWidth: 1,
            borderRadius: 2,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } },
          animation: { duration: 0 },
        },
      })
    }
  }, [tfData, chartType, chartTimeframe, activeIdx?.change])

  if (!activeIdx) return null
  const isPositive = activeIdx.change >= 0

  return (
    <section className="chart-section glass-card">
      <div className="chart-header">
        <div className="chart-title-area">
          <h2>{activeIdx.name}</h2>
          <div className="chart-price-display">
            <span className="chart-live-price">₹{formatIndian(activeIdx.value)}</span>
            <span className={`chart-live-change ${isPositive ? 'positive' : 'negative'}`}>
              {isPositive ? '+' : ''}{activeIdx.change.toFixed(2)} ({isPositive ? '+' : ''}{activeIdx.pctChange.toFixed(2)}%)
            </span>
          </div>
        </div>
        <div className="chart-controls">
          <div className="chart-timeframe">
            {['1D', '1W', '1M', '3M', '1Y'].map(tf => (
              <button key={tf} className={`tf-btn ${chartTimeframe === tf ? 'active' : ''}`}
                onClick={() => setChartTimeframe(tf)}>{tf}</button>
            ))}
          </div>
          <div className="chart-type-toggle">
            <button className={`ct-btn ${chartType === 'area' ? 'active' : ''}`}
              onClick={() => setChartType('area')} title="Area Chart">📈</button>
            <button className={`ct-btn ${chartType === 'candle' ? 'active' : ''}`}
              onClick={() => setChartType('candle')} title="Candlestick">🕯️</button>
          </div>
        </div>
      </div>
      <div className="chart-canvas-wrapper">
        <canvas ref={mainRef}></canvas>
      </div>
      <div className="chart-volume-wrapper">
        <canvas ref={volRef}></canvas>
      </div>
    </section>
  )
}
