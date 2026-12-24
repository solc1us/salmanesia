import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '../context/auth.js'

function isRouteMatch(path, prefix) {
  return path === prefix || path.startsWith(prefix + '/') || path.startsWith(prefix + '?')
}

function getRedirectTarget(from, role) {
  const isSafePath =
    typeof from === 'string' &&
    from.startsWith('/') &&
    !from.startsWith('//') &&
    !isRouteMatch(from, '/login') &&
    !isRouteMatch(from, '/register')

  if (isSafePath) {
    if (isRouteMatch(from, '/creator') && role !== 'ADMIN') return '/tickets'
    if (isRouteMatch(from, '/tickets') && role !== 'USER') return '/creator'
    return from
  }

  return role === 'ADMIN' ? '/creator' : '/tickets'
}

function getLoginErrorMessage(error) {
  if (!error?.status) return 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.'
  if (error.status === 401) return 'Username atau password salah.'
  if (error.status >= 500) return 'Layanan login sedang tidak tersedia. Coba beberapa saat lagi.'
  return error.message || 'Login gagal. Periksa kembali data kamu.'
}

export default function LoginPage() {
  const { user, loading, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from
  const registeredMessage = location.state?.registeredMessage

  if (loading) {
    return (
      <section aria-labelledby="login-title" className="mx-auto max-w-md py-8">
        <p role="status" className="text-center text-sm text-slate-600">Memeriksa sesi…</p>
      </section>
    )
  }

  if (user && !submitting) {
    return <Navigate to={getRedirectTarget(from, user.role)} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const trimmedUsername = username.trim()
    if (!trimmedUsername || !password) {
      setError('Username dan password wajib diisi.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const loggedInUser = await login(trimmedUsername, password)
      navigate(getRedirectTarget(from, loggedInUser.role), { replace: true })
    } catch (err) {
      setError(getLoginErrorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <section aria-labelledby="login-title" className="mx-auto max-w-md py-4 sm:py-8">
      <Card className="gap-6 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-6">
          <Badge variant="secondary" className="mb-2">Akun Salmanesia</Badge>
          <h1 id="login-title" className="mb-0 tracking-tight">Login</h1>
          <p className="text-sm leading-6">Masuk dengan akun peserta atau admin Salmanesia.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {registeredMessage && !error && (
              <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">{registeredMessage}</p>
            )}
            <div>
              <Label htmlFor="login-username" className="mb-2">Username</Label>
              <Input
                id="login-username"
                name="username"
                autoComplete="username"
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : undefined}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="min-h-11 bg-white"
              />
            </div>
            <div>
              <Label htmlFor="login-password" className="mb-2">Password</Label>
              <Input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : undefined}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-11 bg-white"
              />
            </div>
            {error && (
              <p id="login-error" role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>
            )}
            <Button type="submit" disabled={submitting} aria-busy={submitting} className="min-h-11 w-full">
              {submitting ? 'Memproses…' : 'Login'}
            </Button>
          </form>
          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            Belum punya akun?{' '}
            <Link to="/register" state={from ? { from } : undefined} className="font-medium text-teal-900 underline underline-offset-4 hover:text-teal-700">
              Daftar di sini
            </Link>
          </p>
        </CardContent>
      </Card>
    </section>
  )
}
