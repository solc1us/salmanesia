import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import TicketCard from '../components/TicketCard.jsx'
import { useAuth } from '../context/auth.js'
import { eventStart } from '../lib/ticketing-time.js'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

function ticketErrorMessage(error) {
  if (error.status === 401) return 'Sesi tidak valid. Silakan masuk kembali.'
  if (error.status === 403) return 'Akun ini tidak diizinkan mengakses tiket peserta.'
  if (!error.status) return 'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.'
  return null
}

export default function MyTicketsPage() {
  const { user, loading, request } = useAuth()
  const location = useLocation()
  const from = location.pathname + location.search + location.hash

  return (
    <section aria-labelledby="my-tickets-title">
      <header className="mb-8 rounded-2xl border border-teal-100 bg-teal-50 p-6 sm:p-8">
        <p className="mb-2 text-sm font-semibold text-teal-700">Tiket digital</p>
        <h1 id="my-tickets-title" className="text-3xl tracking-tight sm:text-4xl">Tiket Saya</h1>
        <p className="leading-relaxed">Daftar tiket dari registrasi event kamu.</p>
      </header>
      {loading ? <p role="status">Memeriksa sesi…</p> : !user ? (
        <Card className="gap-3 p-6 shadow-none">
          <p>Masuk untuk melihat tiket. Jika sesi berakhir, silakan masuk kembali.</p>
          <Button asChild className="w-fit"><Link to="/login" state={{ from }}>Masuk</Link></Button>
        </Card>
      ) : user.role !== 'USER' ? (
        <p role="alert" className="rounded-xl bg-white p-6">Akun ini tidak diizinkan mengakses tiket peserta.</p>
      ) : (
        <TicketList key={user.id} request={request} />
      )}
    </section>
  )
}

function TicketList({ request }) {
  const [tickets, setTickets] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState(null)
  const [pendingId, setPendingId] = useState(null)
  const [now, setNow] = useState(Date.now)
  const cancellation = useRef(null)

  function refreshTickets() {
    setTickets(null)
    setLoadError('')
    setVersion((value) => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    request('/me/tickets', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setTickets(data)
          setNow(Date.now())
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(ticketErrorMessage(error) ?? 'Tiket tidak dapat dimuat.')
      })
    return () => controller.abort()
  }, [request, version])

  useEffect(() => () => cancellation.current?.abort(), [])

  // Update eligibility at the next event start, without polling the API.
  useEffect(() => {
    let nextStart = Infinity
    for (const ticket of tickets ?? []) {
      const startsAt = eventStart(ticket.event)
      if (ticket.checkedInAt === null && startsAt > now) nextStart = Math.min(nextStart, startsAt)
    }
    if (!Number.isFinite(nextStart)) return
    const timer = setTimeout(() => setNow(Date.now()), Math.min(Math.max(nextStart - Date.now(), 0), 2_147_483_647))
    return () => clearTimeout(timer)
  }, [now, tickets])

  async function cancelTicket(ticket) {
    if (cancellation.current) return
    const attemptedAt = new Date().getTime()
    if (attemptedAt >= eventStart(ticket.event)) {
      setNow(attemptedAt)
      setNotice({ error: true, text: 'Event sudah dimulai. Registrasi tidak dapat dibatalkan.' })
      return
    }

    const controller = new AbortController()
    cancellation.current = controller
    setPendingId(ticket.id)
    setNotice(null)
    try {
      // The shared client returns null for HTTP 204; there is no JSON body.
      await request(`/me/registrations/${encodeURIComponent(ticket.id)}`, { method: 'DELETE', signal: controller.signal })
      if (controller.signal.aborted) return
      setTickets((current) => current?.filter((item) => item.id !== ticket.id) ?? null)
      setNotice({ text: 'Registrasi berhasil dibatalkan. Tiket tersebut tidak berlaku lagi.' })
    } catch (error) {
      if (controller.signal.aborted) return
      let text = ticketErrorMessage(error) ?? 'Registrasi tidak dapat dibatalkan. Silakan coba lagi.'
      if (error.status === 404) {
        text = 'Registrasi tidak lagi tersedia. Daftar tiket diperbarui.'
        refreshTickets()
      } else if (error.status === 409) {
        if (error.message === 'Ticket is already checked in') text = 'Kehadiran sudah dicatat. Registrasi tidak dapat dibatalkan.'
        else if (error.message === 'Event has already started') text = 'Event sudah dimulai. Registrasi tidak dapat dibatalkan.'
        else text = 'Registrasi berubah saat diproses. Periksa kembali daftar tiket.'
        refreshTickets()
      }
      setNotice({ error: true, text })
    } finally {
      cancellation.current = null
      if (!controller.signal.aborted) setPendingId(null)
    }
  }

  return (
    <>
      {notice && <p role={notice.error ? 'alert' : 'status'} className={`mb-6 rounded-xl p-4 ${notice.error ? 'bg-red-50 text-red-800' : 'bg-teal-50 text-teal-900'}`}>{notice.text}</p>}
      {loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
          <p role="alert">{loadError}</p>
          <Button variant="outline" className="mt-3" onClick={refreshTickets}>Coba lagi</Button>
        </div>
      ) : tickets === null ? (
        <p role="status" className="rounded-xl border border-slate-200 bg-white p-6">Memuat tiket…</p>
      ) : tickets.length === 0 ? (
        <Card className="gap-0 px-6 py-12 text-center shadow-none">
          <h2 className="text-lg font-semibold text-slate-900">Belum ada tiket.</h2>
          <p className="mt-2">Jelajahi event untuk menemukan kegiatan pilihanmu.</p>
          <Button asChild className="mx-auto mt-6 min-h-11"><Link to="/events">Jelajahi Event</Link></Button>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {tickets.map((ticket) => (
            <li key={ticket.id} className="min-w-0">
              <TicketCard ticket={ticket} now={now} onCancel={cancelTicket} cancelDisabled={pendingId !== null} cancelling={pendingId === ticket.id} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
