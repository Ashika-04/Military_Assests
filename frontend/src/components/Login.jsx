// import { useState } from 'react'
// import './Login.css'
// function Login({ onLogin }) {
//   const [username, setUsername] = useState('')
//   const [password, setPassword] = useState('')
//   const [error, setError] = useState('')

//   const handleSubmit = async (e) => {
//     e.preventDefault()
//     try {
//       const res = await fetch('http://localhost:3000/api/login', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ username, password })
//       })
//       const data = await res.json()
//       if (data.token) {
//         onLogin(data.token, data.role, data.base_id)
//       } else {
//         setError(data.error)
//       }
//     } catch (err) {
//       setError('Error logging in')
//     }
//   }

//   return (
//     <div>
//       <h1>Login</h1>
//       <form onSubmit={handleSubmit}>
//         <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Username" />
//         <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" />
//         <button type="submit">Login</button>
//       </form>
//       {error && <p>{error}</p>}
//     </div>
//   )
// }

// export default Login
import { useState } from 'react'
import './Login.css'

function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    
    try {
      const res = await fetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const data = await res.json()
      if (data.token) {
        onLogin(data.token, data.role, data.base_id)
      } else {
        setError(data.error || 'Login failed')
      }
    } catch (err) {
      setError('Error logging in. Please check your connection.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="login-container">
      <h1>Login</h1>
      <form onSubmit={handleSubmit} className="login-form">
        <div className="input-group">
          <input 
            value={username} 
            onChange={e => setUsername(e.target.value)} 
            placeholder="Username" 
            required
            disabled={isLoading}
          />
        </div>
        
        <div className="input-group password-container">
          <input 
            type={showPassword ? "text" : "password"}
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            placeholder="Password" 
            required
            disabled={isLoading}
          />
          <button 
            type="button" 
            className="toggle-password"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex={-1} // Prevent tab focus for better accessibility flow
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
        
        <button 
          type="submit" 
          className={isLoading ? "login-button loading" : "login-button"}
          disabled={isLoading}
        >
          {isLoading ? '' : 'Login'}
        </button>
      </form>
      {error && <p className="error-message">{error}</p>}
    </div>
  )
}

export default Login