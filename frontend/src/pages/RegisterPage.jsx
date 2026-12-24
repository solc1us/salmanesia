import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '../context/auth.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const textEncoder = new TextEncoder()

function isRouteMatch(path, prefix) {
  return path === prefix || path.startsWith(prefix + '/') || path.startsWith(prefix + '?')
}

function getRegisterRedirect(from) {
  const isSafePath =
    typeof from === 'string' &&
    from.startsWith('/') &&
    !from.startsWith('//') &&
    !isRouteMatch(from, '/login') &&
    !isRouteMatch(from, '/register') &&
    !isRouteMatch(from, '/creator')

  return isSafePath ? from : '/tickets'
}

function getRegisterErrorMessage(error) {
  if (!error?.status) return 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.'
  if (error.status === 409) return error.message || 'Username atau email sudah terdaftar.'
  if (error.status === 400) return error.message || 'Periksa kembali data pendaftaran kamu.'
  if (error.status >= 500) return 'Layanan pendaftaran sedang tidak tersedia. Coba beberapa saat lagi.'
  return error.message || 'Pendaftaran gagal. Coba beberapa saat lagi.'
}

export default function RegisterPage() {
  const { user, loading, register } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from

  if (loading) {
    return (
      <section aria-labelledby="register-title" className="mx-auto max-w-md py-8">
        <p role="status" className="text-center text-sm text-slate-600">Memeriksa sesi…</p>
      </section>
    )
  }

  if (user && !submitting) {
    const target = user.role === 'ADMIN' ? '/creator' : getRegisterRedirect(from)
    return <Navigate to={target} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const trimmedName = name.trim()
    const trimmedUsername = username.trim()
    const trimmedEmail = email.trim()

    if (!trimmedName || !trimmedUsername || !trimmedEmail || !password || !confirmPassword) {
      setError('Semua field wajib diisi.')
      return
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Format email tidak valid.')
      return
    }
    if (textEncoder.encode(password).length > 72) {
      setError('Password maksimal 72 byte.')
      return
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const result = await register({
        name: trimmedName,
        username: trimmedUsername,
        email: trimmedEmail,
        password,
      })
      if (result.loggedIn) {
        navigate(getRegisterRedirect(from), { replace: true })
      } else {
        navigate('/login', {
          replace: true,
          state: { from, registeredMessage: 'Akun berhasil dibuat. Silakan login.' },
        })
      }
    } catch (err) {
      setError(getRegisterErrorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <section aria-labelledby="register-title" className="mx-auto max-w-md py-4 sm:py-8">
      <Card className="gap-6 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-6">
          <Badge variant="secondary" className="mb-2">Akun Peserta</Badge>
          <h1 id="register-title" className="mb-0 tracking-tight">Daftar Akun</h1>
          <p className="text-sm leading-6">Buat akun peserta untuk mendaftar event Salmanesia.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <Label htmlFor="register-name" className="mb-2">Nama Lengkap</Label>
              <Input
                id="register-name"
                name="name"
                autoComplete="name"
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'register-error' : undefined}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="min-h-11 bg-white"
              />
            </div>
            <div>
              <Label htmlFor="register-username" className="mb-2">Username</Label>
              <Input
                id="register-username"
                name="username"
                autoComplete="username"
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'register-error' : undefined}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="min-h-11 bg-white"
              />
            </div>
            <div>
              <Label htmlFor="register-email" className="mb-2">Email</Label>
              <Input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'register-error' : undefined}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-11 bg-white"
              />
            </div>
            <div>
              <Label htmlFor="register-password" className="mb-2">Password</Label>
              <Input
                id="register-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'register-error' : undefined}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-11 bg-white"
              />
            </div>
            <div>
              <Label htmlFor="register-confirm-password" className="mb-2">Konfirmasi Password</Label>
              <Input
                id="register-confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'register-error' : undefined}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="min-h-11 bg-white"
              />
            </div>
            {error && (
              <p id="register-error" role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>
            )}
            <Button type="submit" disabled={submitting} aria-busy={submitting} className="min-h-11 w-full">
              {submitting ? 'Mendaftar…' : 'Daftar'}
            </Button>
          </form>
          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            Sudah punya akun?{' '}
            <Link to="/login" state={from ? { from } : undefined} className="font-medium text-teal-900 underline underline-offset-4 hover:text-teal-700">
              Login
            </Link>
          </p>
        </CardContent>
      </Card>
    </section>
  )
}
