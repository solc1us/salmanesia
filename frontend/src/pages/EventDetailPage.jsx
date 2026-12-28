import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { useAuth } from '../context/auth.js'
import { apiRequest } from '../lib/api.js'
import { formatEventSchedule, todayInJakarta } from '../lib/ticketing-time.js'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import EventCover from '../components/EventCover.jsx'

function registrationErrorMessage(error) {
  switch (error.status) {
    case 400: return 'Data pendaftaran tidak valid.'
    case 401: return 'Sesi tidak valid. Silakan masuk kembali.'
    case 403: return 'Akun ini tidak diizinkan mendaftar.'
    case 404: return 'Event tidak ditemukan.'
    case 409:
      if (error.message === 'Event is full') return 'Kuota event sudah penuh.'
      if (error.message === 'Event date has passed') return 'Tanggal event sudah lewat.'
      return 'Pendaftaran tidak dapat diproses. Muat ulang tiket atau coba lagi.'
    default: return error.status
      ? 'Pendaftaran gagal. Silakan coba lagi.'
      : 'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.'
  }
}

function UserRegistration({ event, user, request, refreshEvent, blocked }) {
  const [ownership, setOwnership] = useState('loading')
  const [ticketVersion, setTicketVersion] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [registered, setRegistered] = useState(false)
  const [message, setMessage] = useState('')
  const submission = useRef(null)
  const isClosed = event.date < todayInJakarta() || event.remainingCapacity <= 0

  useEffect(() => {
    const controller = new AbortController()
    request('/me/tickets', { signal: controller.signal })
      .then((tickets) => {
        if (!controller.signal.aborted) {
          setOwnership(tickets.some((ticket) => ticket.eventId === event.id) ? 'owned' : 'available')
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setOwnership('error')
      })
    return () => controller.abort()
  }, [event.id, request, ticketVersion])

  useEffect(() => () => submission.current?.abort(), [])

  async function submitRegistration() {
    if (submission.current || ownership !== 'available' || blocked || isClosed) return
    const controller = new AbortController()
    submission.current = controller
    setSubmitting(true)
    setMessage('')
    try {
      await request(`/events/${encodeURIComponent(event.id)}/register`, { method: 'POST', signal: controller.signal })
      if (controller.signal.aborted) return
      setRegistered(true)
      refreshEvent()
    } catch (error) {
      if (controller.signal.aborted) return
      if (error.status === 409 && error.message === 'Already registered for this event') {
        setOwnership('owned')
        refreshEvent()
      } else {
        setMessage(registrationErrorMessage(error))
        if (error.status === 404 || error.status === 409) refreshEvent()
      }
    } finally {
      submission.current = null
      if (!controller.signal.aborted) setSubmitting(false)
    }
  }

  if (registered || ownership === 'owned') return (
    <div role="status" className="mt-6 border-t border-slate-200 pt-6">
      <h2 className="text-xl font-bold text-slate-900">{registered ? 'Pendaftaran berhasil. Tiketmu sudah terbit!' : 'Kamu sudah terdaftar.'}</h2>
      <p className="mt-2">Lihat tiket digital dan kode QR di halaman Tiket Saya.</p>
      <Button asChild className="mt-6 min-h-11 w-full"><Link to="/tickets">Lihat Tiket Saya</Link></Button>
    </div>
  )

  return (
    <div className="mt-6 border-t border-slate-200 pt-6">
      <h2 className="text-lg font-bold text-slate-900">Daftar event</h2>
      <p className="mt-3 font-semibold break-words">{user.name}</p>
      <p className="text-sm break-all">{user.email}</p>
      {ownership === 'loading' && <p role="status" className="mt-4">Memeriksa tiket…</p>}
      {ownership === 'error' && (
        <div className="mt-4">
          <p role="alert">Status tiket tidak dapat dimuat.</p>
          <Button variant="outline" className="mt-2" onClick={() => {
            setOwnership('loading')
            setTicketVersion((version) => version + 1)
          }}>Coba lagi</Button>
        </div>
      )}
      {message && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{message}</p>}
      {ownership === 'available' && (confirming ? (
        <div className="mt-4">
          <p>Konfirmasi pendaftaran dengan akun di atas?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" disabled={submitting} onClick={() => setConfirming(false)}>Kembali</Button>
            <Button disabled={isClosed || blocked || submitting} onClick={submitRegistration}>
              {submitting ? 'Mendaftarkan…' : 'Konfirmasi pendaftaran'}
            </Button>
          </div>
        </div>
      ) : (
        <Button disabled={isClosed || blocked} onClick={() => setConfirming(true)} className="mt-6 min-h-11 w-full">Daftar Gratis</Button>
      ))}
    </div>
  )
}

export default function EventDetailPage() {
  const { eventId } = useParams()
  return <EventDetail key={eventId} eventId={eventId} />
}

function EventDetail({ eventId }) {
  const { user, loading, request } = useAuth()
  const location = useLocation()
  const from = location.pathname + location.search + location.hash
  const [event, setEvent] = useState(null)
  const [error, setError] = useState(null)
  const [eventVersion, setEventVersion] = useState(0)
  const [refreshing, setRefreshing] = useState(true)

  function refreshEvent() {
    setRefreshing(true)
    setError(null)
    setEventVersion((version) => version + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    apiRequest(`/events/${encodeURIComponent(eventId)}`, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setEvent(data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error)
      })
      .finally(() => {
        if (!controller.signal.aborted) setRefreshing(false)
      })
    return () => controller.abort()
  }, [eventId, eventVersion])

  if (!event && refreshing) return <p role="status" className="rounded-xl bg-white p-6">Memuat detail event…</p>
  if (error?.status === 404) {
    return (
      <section className="rounded-xl bg-white p-8 text-center">
        <h1>Event tidak ditemukan</h1>
        <p>Event ini mungkin sudah dihapus atau tautannya tidak valid.</p>
        <Button asChild className="mt-6 min-h-11"><Link to="/events">Kembali ke event</Link></Button>
      </section>
    )
  }

  const eventError = error?.status
    ? 'Detail event tidak dapat dimuat. Silakan coba lagi.'
    : 'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.'
  if (!event) return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
      <p role="alert">{eventError}</p>
      <Button variant="outline" className="mt-3" onClick={refreshEvent}>Coba lagi</Button>
    </div>
  )

  const isPast = event.date < todayInJakarta()
  const isFull = event.remainingCapacity <= 0

  return (
    <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <article className="min-w-0">
        <Card className="gap-0 overflow-hidden py-0 shadow-none">
          <EventCover event={event} className="h-80 sm:h-[32rem]" />
          <CardContent className="p-6 sm:p-8">
            <Badge variant="secondary" className="px-3 py-1">{event.category}</Badge>
            <h1 className="mt-4 text-3xl leading-tight tracking-tight break-words sm:text-4xl">{event.title}</h1>
            <dl className="mt-8 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-slate-500">Tanggal & waktu</dt>
                <dd className="mt-1 font-semibold text-slate-900">{formatEventSchedule(event)}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-500">Lokasi</dt>
                <dd className="mt-1 font-semibold text-slate-900">{event.location}, {event.city}</dd>
              </div>
            </dl>
            <div className="mt-8 border-t border-slate-200 pt-8">
              <h2 className="text-xl font-bold text-slate-900">Tentang event</h2>
              <p className="mt-3 max-w-prose leading-7 break-words">{event.description}</p>
            </div>
          </CardContent>
        </Card>
      </article>

      <aside className="min-w-0 lg:sticky lg:top-6">
        <Card className="gap-0 p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">Tiket</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Gratis</p>
            </div>
            <Badge variant={isFull ? 'destructive' : 'secondary'} className="px-3 py-1">
              {isFull ? 'Penuh' : `${event.remainingCapacity} kursi`}
            </Badge>
          </div>
          <p className="mt-2 text-sm text-slate-600">{event.registeredCount} dari {event.capacity} kursi terisi</p>
          {refreshing && <p role="status" className="mt-3 text-sm">Memperbarui kuota…</p>}
          {error && (
            <div className="mt-3">
              <p role="alert">{eventError}</p>
              <Button variant="outline" className="mt-2" onClick={refreshEvent}>Muat ulang kuota</Button>
            </div>
          )}
          {isPast && <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm font-medium text-slate-700">Tanggal event sudah lewat.</p>}
          {loading ? <p role="status" className="mt-4">Memeriksa sesi…</p> : user?.role === 'USER' ? (
            <UserRegistration key={user.id} event={event} user={user} request={request} refreshEvent={refreshEvent} blocked={refreshing || Boolean(error)} />
          ) : user ? (
            <p className="mt-4 text-sm">Akun ini tidak diizinkan mendaftar sebagai peserta.</p>
          ) : !isPast && !isFull && (
            <>
              <p className="mt-4 text-sm">Masuk untuk mendaftar. Jika sesi berakhir, silakan masuk kembali.</p>
              <Button asChild className="mt-3 min-h-11 w-full"><Link to="/login" state={{ from }}>Masuk untuk Mendaftar</Link></Button>
            </>
          )}
        </Card>
      </aside>
    </section>
  )
}
