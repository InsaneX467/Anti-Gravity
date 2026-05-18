import { memo } from 'react'

export default memo(function NewsFeed({ news }) {
  return (
    <section className="news-feed glass-card">
      <div className="section-header">
        <h2>📰 Market Pulse</h2>
      </div>
      <div className="news-list">
        {news.map((item, i) => (
          <div className="news-item" key={i}>
            <div className="news-meta">
              <span className="news-tag">{item.tag}</span>
              <span className="news-time">{item.time}</span>
            </div>
            <div className="news-title">{item.title}</div>
          </div>
        ))}
      </div>
    </section>
  )
})
