import { useState, useEffect } from 'react'
import './Dashboard.css'

function Dashboard({ token, role, baseId }) {
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [bases, setBases] = useState([])
  const [types, setTypes] = useState([])
  const [selectedBase, setSelectedBase] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [metrics, setMetrics] = useState({})
  const [details, setDetails] = useState({})
  const [showDetails, setShowDetails] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    fetch('http://localhost:3000/api/bases', { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (role === 'commander') {
          setBases(data.filter(b => b.id === baseId))
          setSelectedBase(baseId)
        } else {
          setBases(data)
        }
      })
    fetch('http://localhost:3000/api/equipment_types', { headers: { Authorization: token } })
      .then(res => res.json())
      .then(setTypes)
  }, [token, role, baseId])

  const loadMetrics = () => {
    setIsLoading(true)
    fetch(`http://localhost:3000/api/dashboard?from_date=${fromDate}&to_date=${toDate}&base=${selectedBase}&type=${selectedType}`, { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          alert(data.error)
        } else {
          setMetrics(data)
        }
      })
      .catch(err => {
        alert('Error loading metrics')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  const loadDetails = () => {
    setIsLoading(true)
    setShowDetails(true)
    fetch(`http://localhost:3000/api/net_details?from_date=${fromDate}&to_date=${toDate}&base=${selectedBase}&type=${selectedType}`, { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          alert(data.error)
        } else {
          setDetails(data)
        }
      })
      .catch(err => {
        alert('Error loading details')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  return (
    <div className={`dashboard-container ${isLoading ? 'dashboard-loading' : ''}`}>
      <h1>Equipment Dashboard</h1>
      
      <div className="dashboard-filters">
        <div className="filter-group">
          <label>From Date</label>
          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
        </div>
        
        <div className="filter-group">
          <label>To Date</label>
          <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
        </div>
        
        <div className="filter-group">
          <label>Base</label>
          <select value={selectedBase} onChange={e => setSelectedBase(e.target.value)} disabled={role === 'commander'}>
            <option value="">All Bases</option>
            {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        
        <div className="filter-group">
          <label>Equipment Type</label>
          <select value={selectedType} onChange={e => setSelectedType(e.target.value)}>
            <option value="">All Types</option>
            {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        
        <button className="dashboard-button" onClick={loadMetrics} disabled={isLoading}>
          Load Metrics
        </button>
      </div>
      
      {metrics.opening !== undefined && (
        <div className="dashboard-metrics">
          <h2>Equipment Metrics</h2>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Opening Balance</div>
              <div className="metric-value">{metrics.opening || 0}</div>
            </div>
            
            <div className="metric-card">
              <div className="metric-label">Assigned</div>
              <div className="metric-value">{metrics.assigned || 0}</div>
            </div>
            
            <div className="metric-card">
              <div className="metric-label">Expended</div>
              <div className="metric-value">{metrics.expended || 0}</div>
            </div>
            
            <div className="metric-card">
              <div className="metric-label">Closing Balance</div>
              <div className="metric-value">{metrics.closing || 0}</div>
            </div>
            
            <div className="metric-card">
              <div className="metric-label">Net Movement</div>
              <div className={`metric-value ${metrics.net_movement > 0 ? 'positive-value' : metrics.net_movement < 0 ? 'negative-value' : ''}`}>
                {metrics.net_movement > 0 ? '+' : ''}{metrics.net_movement || 0}
              </div>
            </div>
          </div>
          
          <button className="dashboard-button" onClick={loadDetails} disabled={isLoading} style={{marginTop: '20px'}}>
            {showDetails ? 'Refresh Details' : 'Show Net Details'}
          </button>
        </div>
      )}
      
      {showDetails && (
        <div className="dashboard-details">
          <div className="details-header">
            <h2>Net Movement Details</h2>
          </div>
          
          <div className="details-grid">
            <div className="detail-card">
              <div className="detail-label">Purchases</div>
              <div className="detail-value">{details.purchases || 0}</div>
            </div>
            
            <div className="detail-card">
              <div className="detail-label">Transfer In</div>
              <div className="detail-value">{details.transfer_in || 0}</div>
            </div>
            
            <div className="detail-card">
              <div className="detail-label">Transfer Out</div>
              <div className="detail-value">{details.transfer_out || 0}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard