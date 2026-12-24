import { useCallback, useEffect, useRef, useState } from 'react'
import { apiRequest } from '../lib/api.js'
import { AuthContext } from './auth.js'

const TOKEN_STORAGE_KEY = 'salmanesia-access-token'

function readToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

function saveToken(token) {
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    return
  }
}

function clearToken() {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    return
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(readToken()))
  const tokenRef = useRef(null)
  const sessionVersionRef = useRef(0)

  const clearExpiredSession = useCallback((expiredToken) => {
    if (tokenRef.current !== expiredToken) return
    tokenRef.current = null
    clearToken()
    setSession(null)
  }, [])

  useEffect(() => {
    const savedToken = readToken()
    if (!savedToken) {
      tokenRef.current = null
      return
    }

    tokenRef.current = savedToken
    const controller = new AbortController()
    const version = sessionVersionRef.current

    apiRequest('/auth/me', {
      token: savedToken,
      signal: controller.signal,
      onUnauthorized: (expired) => {
        if (!controller.signal.aborted && version === sessionVersionRef.current) {
          clearExpiredSession(expired)
        }
      },
    })
      .then((data) => {
        if (controller.signal.aborted || version !== sessionVersionRef.current) return
        const profile = data?.user ?? data
        if (!profile?.id) {
          clearExpiredSession(savedToken)
          return
        }
        setSession({ accessToken: savedToken, user: profile })
      })
      .catch((error) => {
        if (controller.signal.aborted || version !== sessionVersionRef.current) return
        if (error?.status === 401) {
          clearExpiredSession(savedToken)
        } else {
          setSession(null)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted && version === sessionVersionRef.current) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [clearExpiredSession])

  const logout = useCallback(() => {
    sessionVersionRef.current += 1
    tokenRef.current = null
    clearToken()
    setSession(null)
    setLoading(false)
  }, [])

  const login = useCallback(async (username, password) => {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: { username, password },
    })
    if (!result?.accessToken || !result?.user) {
      throw new Error('Respons login dari server tidak lengkap.')
    }
    sessionVersionRef.current += 1
    tokenRef.current = result.accessToken
    saveToken(result.accessToken)
    setSession({ accessToken: result.accessToken, user: result.user })
    setLoading(false)
    return result.user
  }, [])

  const register = useCallback(async ({ name, username, email, password }) => {
    const result = await apiRequest('/auth/register', {
      method: 'POST',
      body: { name, username, email, password },
    })
    if (result?.accessToken && result?.user) {
      sessionVersionRef.current += 1
      tokenRef.current = result.accessToken
      saveToken(result.accessToken)
      setSession({ accessToken: result.accessToken, user: result.user })
      setLoading(false)
      return { user: result.user, loggedIn: true }
    }
    return { user: result?.user ?? result, loggedIn: false }
  }, [])

  const token = session?.accessToken ?? null

  const request = useCallback((path, options) => apiRequest(path, {
    ...options,
    token,
    onUnauthorized: clearExpiredSession,
  }), [token, clearExpiredSession])

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, loading, login, register, logout, request }}>
      {children}
    </AuthContext.Provider>
  )
}
