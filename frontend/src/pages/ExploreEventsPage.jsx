import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import EventCard from '../components/EventCard.jsx'
import { apiRequest } from '../lib/api.js'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ExploreEventsPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const selectedCategory = searchParams.get('category') ?? ''

  useEffect(() => {
    const controller = new AbortController()

    async function loadEvents() {
      try {
        const result = await apiRequest('/events', { signal: controller.signal })
        if (!Array.isArray(result)) {
          throw new Error('Format daftar event dari server tidak valid.')
        }
        setEvents(result)
        setError('')
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Event gagal dimuat.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadEvents()
    return () => controller.abort()
  }, [reloadKey])

  const categories = useMemo(() => [...new Set(events.map((event) => event.category))], [events])
  const filteredEvents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return events.filter((event) =>
      (!normalizedQuery || event.title.toLowerCase().includes(normalizedQuery)) &&
      (!selectedCategory || event.category === selectedCategory),
    )
  }, [events, query, selectedCategory])

  function updateFilters(nextQuery, nextCategory) {
    const nextParams = new URLSearchParams()
    if (nextQuery.trim()) nextParams.set('q', nextQuery.trim())
    if (nextCategory) nextParams.set('category', nextCategory)
    setSearchParams(nextParams)
  }

  return (
    <section aria-labelledby="explore-events-title">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold text-teal-700">Cari kegiatanmu</p>
        <h1 id="explore-events-title" className="mt-2 text-3xl tracking-tight sm:text-4xl">Jelajahi Event</h1>
        <p className="leading-7">Temukan event gratis dari kampus dan komunitas pilihanmu.</p>
      </header>

      <div className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-[1fr_220px]">
        <div className="space-y-2">
          <Label htmlFor="event-search">Cari berdasarkan judul event</Label>
          <Input
            id="event-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              updateFilters(event.target.value, selectedCategory)
            }}
            placeholder="Cari judul event..."
            className="min-h-11 bg-white"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-category">Filter kategori</Label>
          <select
            id="event-category"
            value={selectedCategory}
            onChange={(event) => updateFilters(query, event.target.value)}
            className="min-h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-900 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="">Semua kategori</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </div>
      </div>

      {loading && <p role="status" className="mt-6 rounded-xl border border-slate-200 bg-white p-6">Memuat event...</p>}
      {error && <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
        <p>{error}</p>
        <Button type="button" variant="outline" onClick={() => { setLoading(true); setError(''); setReloadKey((key) => key + 1) }} className="mt-4 min-h-11 bg-white">Coba lagi</Button>
      </div>}
      {!loading && !error && (events.length === 0 ? (
        <p className="mt-6 rounded-xl border border-slate-200 bg-white p-6">Belum ada event.</p>
      ) : filteredEvents.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">Event tidak ditemukan</h2>
          <p className="mt-2">Coba gunakan kata kunci atau kategori lain.</p>
          <Button type="button" variant="outline" onClick={() => { setQuery(''); updateFilters('', '') }} className="mt-5 min-h-11">Reset filter</Button>
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm text-slate-600">{filteredEvents.length} event ditemukan</p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                registeredCount={event.registeredCount}
              />
            ))}
          </div>
        </>
      ))}
    </section>
  )
}
