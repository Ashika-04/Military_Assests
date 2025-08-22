import { useState, useEffect } from 'react'
import './AssignmentExpenditure.css'

function AssignmentsExpenditures({ token, role, baseId }) {
  const [bases, setBases] = useState([])
  const [types, setTypes] = useState([])
  const [baseIdAssign, setBaseIdAssign] = useState('')
  const [typeIdAssign, setTypeIdAssign] = useState('')
  const [quantityAssign, setQuantityAssign] = useState('')
  const [personnel, setPersonnel] = useState('')
  const [notesAssign, setNotesAssign] = useState('')
  const [baseIdExpend, setBaseIdExpend] = useState('')
  const [typeIdExpend, setTypeIdExpend] = useState('')
  const [quantityExpend, setQuantityExpend] = useState('')
  const [notesExpend, setNotesExpend] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [selectedBase, setSelectedBase] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [assignments, setAssignments] = useState([])
  const [expenditures, setExpenditures] = useState([])
  const [editId, setEditId] = useState(null)
  const [editQuantity, setEditQuantity] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [editPersonnel, setEditPersonnel] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' })

  useEffect(() => {
    fetch('http://localhost:3000/api/bases', { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (role === 'commander') {
          setBases(data.filter(b => b.id === baseId))
          setBaseIdAssign(baseId)
          setBaseIdExpend(baseId)
          setSelectedBase(baseId)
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

  const addAssignment = () => {
    setIsLoading(true)
    fetch('http://localhost:3000/api/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify({ base_id: baseIdAssign, type_id: typeIdAssign, quantity: quantityAssign, personnel, notes: notesAssign })
    }).then(res => res.json()).then(data => {
      if (data.success) {
        showMessage('Assignment added successfully!', 'success')
        setQuantityAssign('')
        setPersonnel('')
        setNotesAssign('')
        loadAssignments()
      } else {
        showMessage(data.error || 'Error adding assignment', 'error')
      }
    }).catch(err => {
      showMessage('Error adding assignment', 'error')
    }).finally(() => {
      setIsLoading(false)
    })
  }

  const addExpenditure = () => {
    setIsLoading(true)
    fetch('http://localhost:3000/api/expenditures', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify({ base_id: baseIdExpend, type_id: typeIdExpend, quantity: quantityExpend, notes: notesExpend })
    }).then(res => res.json()).then(data => {
      if (data.success) {
        showMessage('Expenditure added successfully!', 'success')
        setQuantityExpend('')
        setNotesExpend('')
        loadExpenditures()
      } else {
        showMessage(data.error || 'Error adding expenditure', 'error')
      }
    }).catch(err => {
      showMessage('Error adding expenditure', 'error')
    }).finally(() => {
      setIsLoading(false)
    })
  }

  const loadAssignments = () => {
    setIsLoading(true)
    fetch(`http://localhost:3000/api/assignments?from_date=${fromDate}&to_date=${toDate}&base=${selectedBase}&type=${selectedType}`, { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          showMessage(data.error, 'error')
        } else {
          setAssignments(data)
        }
      }).catch(err => {
        showMessage('Error loading assignments', 'error')
      }).finally(() => {
        setIsLoading(false)
      })
  }

  const loadExpenditures = () => {
    setIsLoading(true)
    fetch(`http://localhost:3000/api/expenditures?from_date=${fromDate}&to_date=${toDate}&base=${selectedBase}&type=${selectedType}`, { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          showMessage(data.error, 'error')
        } else {
          setExpenditures(data)
        }
      }).catch(err => {
        showMessage('Error loading expenditures', 'error')
      }).finally(() => {
        setIsLoading(false)
      })
  }

  const startEdit = (item, isAssign) => {
    if (role !== 'admin') {
      showMessage('Only admins can edit', 'error')
      return
    }
    setEditId(item.id)
    setEditQuantity(item.quantity)
    setEditNotes(item.notes)
    if (isAssign) setEditPersonnel(item.personnel)
  }

  const updateTransaction = () => {
    setIsLoading(true)
    fetch(`http://localhost:3000/api/transactions/${editId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify({ quantity: editQuantity, notes: editNotes, personnel: editPersonnel })
    }).then(res => res.json()).then(data => {
      if (data.success) {
        showMessage('Transaction updated successfully!', 'success')
        setEditId(null)
        loadAssignments()
        loadExpenditures()
      } else {
        showMessage(data.error || 'Error updating transaction', 'error')
      }
    }).catch(err => {
      showMessage('Error updating transaction', 'error')
    }).finally(() => {
      setIsLoading(false)
    })
  }

  const deleteTransaction = (id) => {
    if (role !== 'admin') {
      showMessage('Only admins can delete', 'error')
      return
    }
    
    if (!window.confirm('Are you sure you want to delete this transaction?')) {
      return
    }
    
    setIsLoading(true)
    fetch(`http://localhost:3000/api/transactions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: token }
    }).then(res => res.json()).then(data => {
      if (data.success) {
        showMessage('Transaction deleted successfully!', 'success')
        loadAssignments()
        loadExpenditures()
      } else {
        showMessage(data.error || 'Error deleting transaction', 'error')
      }
    }).catch(err => {
      showMessage('Error deleting transaction', 'error')
    }).finally(() => {
      setIsLoading(false)
    })
  }

  return (
    <div className={`ae-container ${isLoading ? 'ae-loading' : ''}`}>
      <h1>Assignments & Expenditures</h1>
      
      {message.text && (
        <div className={`ae-alert ae-alert-${message.type}`}>
          {message.text}
        </div>
      )}
      
      {(role === 'admin' || role === 'commander') && (
        <>
          <div className="ae-form-section">
            <h2>Add Assignment</h2>
            <div className="ae-input-group">
              <select value={baseIdAssign} onChange={e => setBaseIdAssign(e.target.value)} disabled={role === 'commander'}>
                <option value="">Select Base</option>
                {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <select value={typeIdAssign} onChange={e => setTypeIdAssign(e.target.value)}>
                <option value="">Select Type</option>
                {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <input type="number" value={quantityAssign} onChange={e => setQuantityAssign(e.target.value)} placeholder="Quantity" />
              <input value={personnel} onChange={e => setPersonnel(e.target.value)} placeholder="Personnel" />
              <input value={notesAssign} onChange={e => setNotesAssign(e.target.value)} placeholder="Notes" />
            </div>
            <button className="ae-button" onClick={addAssignment} disabled={isLoading}>Add Assignment</button>
          </div>
          
          <div className="ae-form-section">
            <h2>Add Expenditure</h2>
            <div className="ae-input-group">
              <select value={baseIdExpend} onChange={e => setBaseIdExpend(e.target.value)} disabled={role === 'commander'}>
                <option value="">Select Base</option>
                {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <select value={typeIdExpend} onChange={e => setTypeIdExpend(e.target.value)}>
                <option value="">Select Type</option>
                {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <input type="number" value={quantityExpend} onChange={e => setQuantityExpend(e.target.value)} placeholder="Quantity" />
              <input value={notesExpend} onChange={e => setNotesExpend(e.target.value)} placeholder="Notes" />
            </div>
            <button className="ae-button" onClick={addExpenditure} disabled={isLoading}>Add Expenditure</button>
          </div>
        </>
      )}
      
      <div className="ae-history-section">
        <h2>History</h2>
        <div className="ae-filters">
          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
          <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
          <select value={selectedBase} onChange={e => setSelectedBase(e.target.value)} disabled={role === 'commander'}>
            <option value="">All Bases</option>
            {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={selectedType} onChange={e => setSelectedType(e.target.value)}>
            <option value="">All Types</option>
            {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button className="ae-button" onClick={loadAssignments} disabled={isLoading}>Load Assignments</button>
          <button className="ae-button" onClick={loadExpenditures} disabled={isLoading}>Load Expenditures</button>
        </div>
        
        <h3>Assignments</h3>
        <ul className="ae-list">
          {assignments.map(a => (
            <li key={a.id} className="ae-list-item">
              <div className="ae-list-item-content">
                <strong>Date:</strong> {a.date} | <strong>Quantity:</strong> {a.quantity} | <strong>Personnel:</strong> {a.personnel} | <strong>Notes:</strong> {a.notes}
              </div>
              <div className="ae-list-item-actions">
                {role === 'admin' && (
                  <>
                    <button className="ae-button" onClick={() => startEdit(a, true)} disabled={isLoading}>Edit</button>
                    <button className="ae-button" onClick={() => deleteTransaction(a.id)} disabled={isLoading}>Delete</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
        
        <h3>Expenditures</h3>
        <ul className="ae-list">
          {expenditures.map(e => (
            <li key={e.id} className="ae-list-item">
              <div className="ae-list-item-content">
                <strong>Date:</strong> {e.date} | <strong>Quantity:</strong> {e.quantity} | <strong>Notes:</strong> {e.notes}
              </div>
              <div className="ae-list-item-actions">
                {role === 'admin' && (
                  <>
                    <button className="ae-button" onClick={() => startEdit(e, false)} disabled={isLoading}>Edit</button>
                    <button className="ae-button" onClick={() => deleteTransaction(e.id)} disabled={isLoading}>Delete</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
      
      {editId && role === 'admin' && (
        <div className="ae-edit-form">
          <h3>Edit Transaction</h3>
          <div className="ae-edit-inputs">
            <input type="number" value={editQuantity} onChange={e => setEditQuantity(e.target.value)} placeholder="Quantity" />
            <input value={editNotes} onChange={e => setEditNotes(e.target.value)} placeholder="Notes" />
            {editPersonnel !== undefined && (
              <input value={editPersonnel} onChange={e => setEditPersonnel(e.target.value)} placeholder="Personnel" />
            )}
          </div>
          <button className="ae-button" onClick={updateTransaction} disabled={isLoading}>Update</button>
          <button className="ae-button" onClick={() => setEditId(null)} disabled={isLoading}>Cancel</button>
        </div>
      )}
    </div>
  )
}

export default AssignmentsExpenditures