import { useState, useEffect } from 'react'

function App() {
  const [news, setNews] = useState(() => JSON.parse(localStorage.getItem('news')) || []);
  const [loading, setLoading] = useState(false)
  const [decisions, setDecisions] = useState(() => JSON.parse(localStorage.getItem('decisions')) || {});
  const [finalized, setFinalized] = useState(false)

  useEffect(() => { localStorage.setItem('news', JSON.stringify(news)); }, [news]);
  useEffect(() => { localStorage.setItem('decisions', JSON.stringify(decisions)); }, [decisions]);
  
  const fetchNews = async () => {
    setLoading(true)
    setFinalized(false)
    setDecisions({})       
    setNews([])            
    localStorage.clear()   
    
    try {
      const res = await fetch('http://127.0.0.1:8000/api/news')
      const data = await res.json()
      setNews(data.news)
    } catch (err) {
      console.error('Failed to fetch news:', err)
    } finally {
      setLoading(false)
    }
  }

  const decide = (id, decision) => {
    setDecisions(prev => ({ ...prev, [id]: decision }))
  }

  const approved = news.filter(item => decisions[item.id] === 'approved')
  const pending = news.filter(item => !decisions[item.id])

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h1>News Agent Review Desk</h1>

      <button onClick={fetchNews} disabled={loading}>
        {loading ? 'Fetching...' : 'Fetch Today\'s News'}
      </button>

      {!finalized && news.length > 0 && (
        <>
          <p>{pending.length} pending · {approved.length} approved</p>

          <ul style={{ listStyle: 'none', padding: 0 }}>
            {news.map(item => (
              <li key={item.id} style={{
                border: '1px solid #ccc',
                padding: '10px',
                marginBottom: '10px',
                borderRadius: '6px',
                opacity: decisions[item.id] === 'rejected' ? 0.4 : 1,
              }}>
                <div>
                  <strong>[{item.category}]</strong>{" "}
                  <a 
                    href={item.link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ color: '#0066cc', textDecoration: 'none' }}
                  >
                    {item.title}
                  </a>
                  <span style={{ float: 'right', color: '#888' }}>⭐ {item.importance}</span>
                </div>
                <div style={{ marginTop: '8px' }}>
                  <button
                    onClick={() => decide(item.id, 'approved')}
                    style={{ marginRight: '8px', background: decisions[item.id] === 'approved' ? '#4caf50' : undefined, color: decisions[item.id] === 'approved' ? 'white' : undefined }}
                  >Approve</button>
                  <button
                    onClick={() => decide(item.id, 'rejected')}
                    style={{ background: decisions[item.id] === 'rejected' ? '#f44336' : undefined, color: decisions[item.id] === 'rejected' ? 'white' : undefined }}
                  >Reject</button>
                </div>
              </li>
            ))}
          </ul>

          <button
            onClick={() => setFinalized(true)}
            disabled={approved.length === 0}
            style={{ marginTop: '10px', padding: '8px 16px' }}
          >
            Finalize briefing ({approved.length} approved)
          </button>
        </>
      )}

      {finalized && (
        <div style={{ marginTop: '20px', borderTop: '2px solid #333', paddingTop: '10px' }}>
          <h2>Final Briefing</h2>
          {approved.length === 0 ? (
            <p>No items approved.</p>
          ) : (
            <ol>
              {approved.map(item => (
                <li key={item.id} style={{ marginBottom: '8px' }}>
                  <strong>[{item.category}]</strong>{" "}
                  <a href={item.link} target="_blank" rel="noopener noreferrer">
                    {item.title}
                  </a>
                </li>
              ))}
            </ol>
          )}
          <button onClick={() => setFinalized(false)}>Back to review</button>
        </div>
      )}
    </div>
  )
}

export default App