import { useCallback, useState } from 'react'
import { apiRequest } from '../lib/api.js'
import { AuthContext } from './auth.js'

// Phase 4 provides an in-memory session. Ariz owns restoration and the login UI.
// Keep the UTS demo flag separate. It is never used as an API token.
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const token = session?.accessToken
  const logout = useCallback(() => setSession(null), [])
  const login = useCallback(async (username, password) => {
    const result = await apiRequest('/auth/login', { method: 'POST', body: { username, password } })
    setSession(result)
    return result.user
  }, [])

  const request = useCallback((path, options) => apiRequest(path, {
    ...options, token,
    onUnauthorized: expired => setSession(current => current?.accessToken === expired ? null : current),
  }), [token])

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, loading: false, login, logout, request }}>
      {children}
    </AuthContext.Provider>
  )
}
