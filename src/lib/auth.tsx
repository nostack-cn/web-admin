'use client'

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react'
import { authApi, Admin, clearTokens } from './api'

interface AuthContextType {
  admin: Admin | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    try {
      const profile = await authApi.getProfile()
      setAdmin(profile)
    } catch {
      setAdmin(null)
      clearTokens()
    }
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (token) {
      refreshProfile().finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [refreshProfile])

  const login = async (username: string, password: string) => {
    const result = await authApi.login(username, password)
    setAdmin(result.admin)
  }

  const logout = () => {
    authApi.logout()
    setAdmin(null)
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
