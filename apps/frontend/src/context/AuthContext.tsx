import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'
import type { User, AuthState } from '../types'

const AuthContext = createContext<{
  user: User | null
  token: string | null
  isAuthenticated: boolean
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, name: string, password: string) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
}>({
  user: null,
  token: null,
  isAuthenticated: false,
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  checkAuth: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const checkAuth = useCallback(async () => {
    try {
      const storedToken = localStorage.getItem('avynt_token')
      const storedUser = localStorage.getItem('avynt_user')

      if (storedToken && storedUser) {
        setToken(storedToken)
        setUser(JSON.parse(storedUser))
      }
    } catch {
      localStorage.removeItem('avynt_token')
      localStorage.removeItem('avynt_user')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const login = async (email: string, password: string) => {
    const data = await api.login({ email, password })
    setUser(data.user)
    setToken(data.token)
    localStorage.setItem('avynt_token', data.token)
    localStorage.setItem('avynt_user', JSON.stringify(data.user))
  }

  const register = async (email: string, name: string, password: string) => {
    const data = await api.register({ email, name, password })
    setUser(data.user)
    setToken(data.token)
    localStorage.setItem('avynt_token', data.token)
    localStorage.setItem('avynt_user', JSON.stringify(data.user))
  }

  const logout = async () => {
    try {
      await api.logout()
    } catch {
      // Ignore logout errors
    }
    setUser(null)
    setToken(null)
    localStorage.removeItem('avynt_token')
    localStorage.removeItem('avynt_user')
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!token, loading, login, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
