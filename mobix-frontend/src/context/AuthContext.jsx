import { createContext, useContext, useState } from 'react'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const token = localStorage.getItem('mobix_token')
      if (!token) return null
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
      if (payload.exp * 1000 <= Date.now()) return null
      return JSON.parse(localStorage.getItem('mobix_user'))
    } catch {
      return null
    }
  })

  const login = (userData, token) => {
    localStorage.setItem('mobix_token', token)
    localStorage.setItem('mobix_user', JSON.stringify(userData))
    setUser(userData)
  }

  const logout = () => {
    localStorage.removeItem('mobix_token')
    localStorage.removeItem('mobix_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
