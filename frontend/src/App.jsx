import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import Purchases from './components/Purchases'
import Transfers from './components/Transfers'
import AssignmentsExpenditures from './components/AssignmentsExpenditures'

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [role, setRole] = useState(null)
  const [baseId, setBaseId] = useState(null)

  useEffect(() => {
    if (token) {
      fetch('http://localhost:3000/api/login', {
        headers: { Authorization: token }
      }).then(res => res.json()).then(data => {
        if (data.role) {
          setRole(data.role)
          setBaseId(data.base_id)
        }
      }).catch(() => {
        localStorage.removeItem('token')
        setToken(null)
        setRole(null)
        setBaseId(null)
      })
    }
  }, [token])

  const handleLogin = (newToken, userRole, userBaseId) => {
    localStorage.setItem('token', newToken)
    setToken(newToken)
    setRole(userRole)
    setBaseId(userBaseId)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setToken(null)
    setRole(null)
    setBaseId(null)
  }

  return (
    <Router>
      <div>
        {token && (
          <nav>
            <Link to="/dashboard">Dashboard</Link>
            {role !== 'logistics' && <Link to="/assignments">Assignments & Expenditures</Link>}
            <Link to="/purchases">Purchases</Link>
            <Link to="/transfers">Transfers</Link>
            <button onClick={handleLogout}>Logout</button>
          </nav>
        )}
        <Routes>
          <Route path="/login" element={token ? <Navigate to="/dashboard" /> : <Login onLogin={handleLogin} />} />
          <Route path="/dashboard" element={token ? <Dashboard token={token} role={role} baseId={baseId} /> : <Navigate to="/login" />} />
          <Route path="/purchases" element={token ? <Purchases token={token} role={role} baseId={baseId} /> : <Navigate to="/login" />} />
          <Route path="/transfers" element={token ? <Transfers token={token} role={role} baseId={baseId} /> : <Navigate to="/login" />} />
          <Route path="/assignments" element={token ? <AssignmentsExpenditures token={token} role={role} baseId={baseId} /> : <Navigate to="/login" />} />
          <Route path="*" element={<Navigate to={token ? "/dashboard" : "/login"} />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App