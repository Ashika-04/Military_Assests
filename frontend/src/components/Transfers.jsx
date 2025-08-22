import { useState, useEffect } from 'react'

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

  const addAssignment = () => {
    fetch('http://localhost:3000/api/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify({ base_id: baseIdAssign, type_id: typeIdAssign, quantity: quantityAssign, personnel, notes: notesAssign })
    }).then(res => res.json()).then(data => {
      if (data.success) {
        alert('Added')
        loadAssignments()
      } else {
        alert(data.error)
      }
    })
  }

  const addExpenditure = () => {
    fetch('http://localhost:3000/api/expenditures', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify({ base_id: baseIdExpend, type_id: typeIdExpend, quantity: quantityExpend, notes: notesExpend })
    }).then(res => res.json()).then(data => {
      if (data.success) {
        alert('Added')
        loadExpenditures()
      } else {
        alert(data.error)
      }
    })
  }

  const loadAssignments = () => {
    fetch(`http://localhost:3000/api/assignments?from_date=${fromDate}&to_date=${toDate}&base=${selectedBase}&type=${selectedType}`, { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (data.error) alert(data.error)
        else setAssignments(data)
      })
  }

  const loadExpenditures = () => {
    fetch(`http://localhost:3000/api/expenditures?from_date=${fromDate}&to_date=${toDate}&base=${selectedBase}&type=${selectedType}`, { headers: { Authorization: token } })
      .then(res => res.json())
      .then(data => {
        if (data.error) alert(data.error)
        else setExpenditures(data)
      })
  }

  const startEdit = (item, isAssign) => {
    if (role !== 'admin') {
      alert('Only admins can edit')
      return
    }
    setEditId(item.id)
    setEditQuantity(item.quantity)
    setEditNotes(item.notes)
    if (isAssign) setEditPersonnel(item.personnel)
  }

  const updateTransaction = () => {
    fetch(`http://localhost:3000/api/transactions/${editId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify({ quantity: editQuantity, notes: editNotes })
    }).then(res => res.json()).then(data => {
      if (data.success) {
        alert('Updated')
        setEditId(null)
        loadAssignments()
        loadExpenditures()
      } else {
        alert(data.error)
      }
    })
  }

  const deleteTransaction = (id) => {
    if (role !== 'admin') {
      alert('Only admins can delete')
      return
    }
    fetch(`http://localhost:3000/api/transactions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: token }
    }).then(res => res.json()).then(data => {
      if (data.success) {
        alert('Deleted')
        loadAssignments()
        loadExpenditures()
      } else {
        alert(data.error)
      }
    })
  }

  return (
    <div>
      <h1>Assignments & Expenditures</h1>
      {(role === 'admin' || role === 'commander') && (
        <>
          <h2>Add Assignment</h2>
          <select value={baseIdAssign} onChange={e => setBaseIdAssign(e.target.value)} disabled={role === 'commander'}>
            <option value="">Base</option>
            {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={typeIdAssign} onChange={e => setTypeIdAssign(e.target.value)}>
            <option value="">Type</option>
            {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <input type="number" value={quantityAssign} onChange={e => setQuantityAssign(e.target.value)} placeholder="Quantity" />
          <input value={personnel} onChange={e => setPersonnel(e.target.value)} placeholder="Personnel" />
          <input value={notesAssign} onChange={e => setNotesAssign(e.target.value)} placeholder="Notes" />
          <button onClick={addAssignment}>Add</button>
          <h2>Add Expenditure</h2>
          <select value={baseIdExpend} onChange={e => setBaseIdExpend(e.target.value)} disabled={role === 'commander'}>
            <option value="">Base</option>
            {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={typeIdExpend} onChange={e => setTypeIdExpend(e.target.value)}>
            <option value="">Type</option>
            {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <input type="number" value={quantityExpend} onChange={e => setQuantityExpend(e.target.value)} placeholder="Quantity" />
          <input value={notesExpend} onChange={e => setNotesExpend(e.target.value)} placeholder="Notes" />
          <button onClick={addExpenditure}>Add</button>
        </>
      )}
      <h2>History</h2>
      <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
      <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
      <select value={selectedBase} onChange={e => setSelectedBase(e.target.value)} disabled={role === 'commander'}>
        <option value="">Base</option>
        {bases.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
      <select value={selectedType} onChange={e => setSelectedType(e.target.value)}>
        <option value="">Type</option>
        {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <button onClick={loadAssignments}>Load Assignments</button>
      <ul>
        {assignments.map(a => (
          <li key={a.id}>
            Date: {a.date}, Quantity: {a.quantity}, Personnel: {a.personnel}, Notes: {a.notes}
            {role === 'admin' && (
              <>
                <button onClick={() => startEdit(a, true)}>Edit</button>
                <button onClick={() => deleteTransaction(a.id)}>Delete</button>
              </>
            )}
          </li>
        ))}
      </ul>
      <button onClick={loadExpenditures}>Load Expenditures</button>
      <ul>
        {expenditures.map(e => (
          <li key={e.id}>
            Date: {e.date}, Quantity: {e.quantity}, Notes: {e.notes}
            {role === 'admin' && (
              <>
                <button onClick={() => startEdit(e, false)}>Edit</button>
                <button onClick={() => deleteTransaction(e.id)}>Delete</button>
              </>
            )}
          </li>
        ))}
      </ul>
      {editId && role === 'admin' && (
        <div>
          <h3>Edit</h3>
          <input type="number" value={editQuantity} onChange={e => setEditQuantity(e.target.value)} />
          <input value={editNotes} onChange={e => setEditNotes(e.target.value)} />
          {editPersonnel && <input value={editPersonnel} onChange={e => setEditPersonnel(e.target.value)} placeholder="Personnel" />}
          <button onClick={updateTransaction}>Update</button>
        </div>
      )}
    </div>
  )
}

export default AssignmentsExpenditures