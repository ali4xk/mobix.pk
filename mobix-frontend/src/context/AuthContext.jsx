import { createContext, useContext, useEffect, useState } from 'react'
import api, { tokenKey } from '../api'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(Boolean(localStorage.getItem(tokenKey)))
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    localStorage.removeItem('mobix_user')
    const token = localStorage.getItem(tokenKey)
    const controller = new AbortController()
    const { signal } = controller
    const reset = () => {
      controller.abort()
      setUser(null)
      setFailed(false)
      setChecking(false)
    }
    const sync = e => {
      if (e.key !== tokenKey && e.key !== null) return
      reset()
      if (localStorage.getItem(tokenKey)) {
        setChecking(true)
        setAttempt(n => n + 1)
      }
    }
    window.addEventListener('storage', sync)
    window.addEventListener('mobix-expired', reset)
    if (token) {
      api.get('/auth/me', { private: true, signal }).then(({ data }) => {
        if (!signal.aborted && token === localStorage.getItem(tokenKey)) setUser(data)
      }).catch(() => {
        if (!signal.aborted && token === localStorage.getItem(tokenKey)) setFailed(true)
      }).finally(() => {
        if (!signal.aborted) setChecking(false)
      })
    }
    return () => {
      controller.abort()
      window.removeEventListener('storage', sync)
      window.removeEventListener('mobix-expired', reset)
    }
  }, [attempt])

  const login = (data, token) => {
    localStorage.setItem(tokenKey, token)
    setFailed(false)
    setUser(data)
  }

  const logout = () => {
    localStorage.removeItem(tokenKey)
    window.dispatchEvent(new Event('mobix-expired'))
  }

  if (checking) return <p role="status" className="empty">Checking your session…</p>
  if (failed) return (
    <div className="empty" role="alert">
      <p>Could not check your session.</p>
      <button className="cat-tab" onClick={() => { setChecking(true); setFailed(false); setAttempt(n => n + 1) }}>Retry</button>
      <button className="cat-tab" onClick={logout}>Continue signed out</button>
    </div>
  )

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
