import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (email: string, name: string, password: string) => Promise<User>
  logout: () => Promise<void>
  checkAuth: () => void
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  isAuthenticated: false,
  loading: true,
  login: async () => ({ id: 0, email: '', name: '', role: 'user' }),
  register: async () => ({ id: 0, email: '', name: '', role: 'user' }),
  logout: async () => {},
  checkAuth: () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const checkAuth = useCallback(() => {
    try {
      const storedToken = localStorage.getItem('avynt_token')
      const storedUser = localStorage.getItem('avynt_user')
      if (storedToken && storedUser) {
        setToken(storedToken)
        setUser(JSON.parse(storedUser))
      } else {
        setToken(null)
        setUser(null)
      }
    } catch {
      localStorage.removeItem('avynt_token')
      localStorage.removeItem('avynt_user')
      setToken(null)
      setUser(null)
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
    return data.user
  }

  const register = async (email: string, name: string, password: string) => {
    const data = await api.register({ email, name, password })
    setUser(data.user)
    setToken(data.token)
    localStorage.setItem('avynt_token', data.token)
    localStorage.setItem('avynt_user', JSON.stringify(data.user))
    return data.user
  }

  const logout = async () => {
    try {
      await api.logout()
    } catch {
      // Ignore logout API errors
    }
    setUser(null)
    setToken(null)
    localStorage.removeItem('avynt_token')
    localStorage.removeItem('avynt_csrf_token')
    localStorage.removeItem('avynt_user')
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        loading,
        login,
        register,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
