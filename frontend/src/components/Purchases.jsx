import { useState, useEffect } from 'react'
import './Purchases.css'

function Purchases({ token, role, baseId }) {
  const [bases, setBases] = useState([])
  const [types, setTypes] = useState([])
  const [baseIdInput, setBaseIdInput] = useState('')
  const [typeId, setTypeId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [notes, setNotes] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [purchases, setPurchases] = useState([])
  const [editId, setEditId] = useState(null)
  const [editQuantity, setEditQuantity] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' })

  useEffect(() => {
    fetch('http://localhost:3000/api/bases', { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (role === 'commander') {
          setBases(data.filter(b => b.id === baseId))
          setBaseIdInput(baseId)
        } else {
          setBases(data)
        }
      })
    fetch('http://localhost:3000/api/equipment_types', { headers: { Authorization: token } })
      .then(res => res.json())
      .then(setTypes)
  }, [token, role, baseId])

  const showMessage = (text, type) => {
    setMessage({ text, type })
    setTimeout(() => setMessage({ text: '', type: '' }), 5000)
  }

  const addPurchase = () => {
    setIsLoading(true)
    fetch('http://localhost:3000/api/purchases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify({ base_id: baseIdInput, type_id: typeId, quantity, notes })
    }).then(res => res.json()).then(data => {
      if (data.success) {
        showMessage('Purchase added successfully!', 'success')
        setQuantity('')
        setNotes('')
        loadPurchases()
      } else {
        showMessage(data.error || 'Error adding purchase', 'error')
      }
    }).catch(err => {
      showMessage('Error adding purchase', 'error')
    }).finally(() => {
      setIsLoading(false)
    })
  }

  const loadPurchases = () => {
    setIsLoading(true)
    fetch(`http://localhost:3000/api/purchases?from_date=${fromDate}&to_date=${toDate}&base=${baseIdInput}&type=${typeId}`, { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          showMessage(data.error, 'error')
        } else {
          setPurchases(data)
        }
      }).catch(err => {
        showMessage('Error loading purchases', 'error')
      }).finally(() => {
        setIsLoading(false)
      })
  }

  const startEdit = (p) => {
    if (role !== 'admin') {
      showMessage('Only admins can edit', 'error')
      return
    }
    setEditId(p.id)
    setEditQuantity(p.quantity)
    setEditNotes(p.notes)
  }

  const updateTransaction = () => {
    setIsLoading(true)
    fetch(`http://localhost:3000/api/transactions/${editId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify({ quantity: editQuantity, notes: editNotes })
    }).then(res => res.json()).then(data => {
      if (data.success) {
        showMessage('Purchase updated successfully!', 'success')
        setEditId(null)
        loadPurchases()
      } else {
        showMessage(data.error || 'Error updating purchase', 'error')
      }
    }).catch(err => {
      showMessage('Error updating purchase', 'error')
    }).finally(() => {
      setIsLoading(false)
    })
  }

  const deleteTransaction = (id) => {
    if (role !== 'admin') {
      showMessage('Only admins can delete', 'error')
      return
    }
    
    if (!window.confirm('Are you sure you want to delete this purchase?')) {
      return
    }
    
    setIsLoading(true)
    fetch(`http://localhost:3000/api/transactions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: token }
    }).then(res => res.json()).then(data => {
      if (data.success) {
        showMessage('Purchase deleted successfully!', 'success')
        loadPurchases()
      } else {
        showMessage(data.error || 'Error deleting purchase', 'error')
      }
    }).catch(err => {
      showMessage('Error deleting purchase', 'error')
    }).finally(() => {
      setIsLoading(false)
    })
  }

  return (
    <div className={`purchases-container ${isLoading ? 'purchase-loading' : ''}`}>
      <h1>Equipment Purchases</h1>
      
      {message.text && (
        <div className={`purchase-alert purchase-alert-${message.type}`}>
          {message.text}
        </div>
      )}
      
      {(role === 'admin' || role === 'commander' || role === 'logistics') && (
        <div className="purchase-form-section">
          <h2>Add New Purchase</h2>
          <div className="purchase-input-group">
            <select value={baseIdInput} onChange={e => setBaseIdInput(e.target.value)} disabled={role === 'commander'}>
              <option value="">Select Base</option>
              {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={typeId} onChange={e => setTypeId(e.target.value)}>
              <option value="">Select Equipment Type</option>
              {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="Quantity" />
            <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes" />
          </div>
          <button className="purchase-button" onClick={addPurchase} disabled={isLoading}>Add Purchase</button>
        </div>
      )}
      
      <div className="purchase-history-section">
        <h2>Purchase History</h2>
        <div className="purchase-filters">
          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} placeholder="From Date" />
          <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} placeholder="To Date" />
          <select value={baseIdInput} onChange={e => setBaseIdInput(e.target.value)} disabled={role === 'commander'}>
            <option value="">All Bases</option>
            {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={typeId} onChange={e => setTypeId(e.target.value)}>
            <option value="">All Types</option>
            {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button className="purchase-button" onClick={loadPurchases} disabled={isLoading}>Load Purchases</button>
        </div>
        
        <ul className="purchase-list">
          {purchases.map(p => (
            <li key={p.id} className="purchase-list-item">
              <div className="purchase-list-item-content">
                <strong>Date:</strong> {p.date} | <strong>Quantity:</strong> {p.quantity} | <strong>Notes:</strong> {p.notes}
              </div>
              <div className="purchase-list-item-actions">
                {role === 'admin' && (
                  <>
                    <button className="purchase-button" onClick={() => startEdit(p)} disabled={isLoading}>Edit</button>
                    <button className="purchase-button" onClick={() => deleteTransaction(p.id)} disabled={isLoading}>Delete</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
      
      {editId && role === 'admin' && (
        <div className="purchase-edit-form">
          <h3>Edit Purchase</h3>
          <div className="purchase-edit-inputs">
            <input type="number" value={editQuantity} onChange={e => setEditQuantity(e.target.value)} placeholder="Quantity" />
            <input value={editNotes} onChange={e => setEditNotes(e.target.value)} placeholder="Notes" />
          </div>
          <button className="purchase-button" onClick={updateTransaction} disabled={isLoading}>Update</button>
          <button className="purchase-button" onClick={() => setEditId(null)} disabled={isLoading}>Cancel</button>
        </div>
      )}
    </div>
  )
}

export default Purchases