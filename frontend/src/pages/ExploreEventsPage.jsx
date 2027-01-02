import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import EventCard from '../components/EventCard.jsx'
import { apiRequest } from '../lib/api.js'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const PAGE_SIZE = 8
const EVENT_CATEGORIES = [
  'Seminar',
  'Workshop',
  'Musik',
  'Olahraga',
  'Seni',
  'Kuliner',
  'Sosial',
  'Kompetisi',
  'Komunitas',
  'Lainnya',
]

export default function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedCategory = searchParams.get('category') ?? ''
  const selectedCity = searchParams.get('city') ?? ''
  const selectedStatus = searchParams.get('status') ?? ''
  const query = searchParams.get('q') ?? ''
  const parsedPage = Number(searchParams.get('page'))
  const currentPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const filters = new URLSearchParams()
  if (query.trim()) filters.set('search', query.trim())
  if (selectedCategory) filters.set('category', selectedCategory)
  if (selectedCity.trim()) filters.set('city', selectedCity.trim())
  if (selectedStatus) filters.set('status', selectedStatus)
  const filterKey = filters.toString()
  const [events, setEvents] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0 })
  const [completedKey, setCompletedKey] = useState(null)
  const [error, setError] = useState('')
  const [filterReloadKey, setFilterReloadKey] = useState(0)
  const hasActiveFilters = Boolean(filterKey)
  const requestKey = `${currentPage}:${filterReloadKey}:${filterKey}`
  const loading = completedKey !== requestKey
  const lastFilters = useRef(filterKey)

  // Read the latest router setter without restarting the request on URL-only edits.
  const correctPage = useEffectEvent((page) => {
    const next = new URLSearchParams(searchParams)
    if (page === 1) next.delete('page')
    else next.set('page', String(page))
    setSearchParams(next, { replace: true })
  })

  useEffect(() => {
    if (!loading) return
    const controller = new AbortController()
    const params = new URLSearchParams(filterKey)
    params.set('page', String(currentPage))
    params.set('limit', String(PAGE_SIZE))

    async function loadFilteredEvents() {
      lastFilters.current = filterKey
      try {
        const result = await apiRequest(`/events?${params.toString()}`, {
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        if (
          !result ||
          !Array.isArray(result.items) ||
          !Number.isInteger(result.page) ||
          !Number.isInteger(result.limit) ||
          !Number.isInteger(result.total)
        ) {
          throw new Error('Format hasil daftar event dari server tidak valid.')
        }
        const lastPage = Math.max(1, Math.ceil(result.total / result.limit))
        if (currentPage > lastPage) {
          controller.abort()
          correctPage(lastPage)
          return
        }
        setEvents(result.items)
        setPagination({ page: result.page, limit: result.limit, total: result.total })
        setError('')
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Filter event gagal dimuat.')
        }
      } finally {
        if (!controller.signal.aborted) setCompletedKey(requestKey)
      }
    }

    // Page changes and retries stay immediate. Only changed filters wait 350 ms.
    const delay = lastFilters.current === filterKey ? 0 : 350
    const timer = setTimeout(loadFilteredEvents, delay)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [filterKey, currentPage, requestKey, loading])

  function updateFilters(nextQuery, nextCategory, nextCity, nextStatus) {
    const nextParams = new URLSearchParams()
    if (nextQuery.trim()) nextParams.set('q', nextQuery)
    if (nextCategory) nextParams.set('category', nextCategory)
    if (nextCity) nextParams.set('city', nextCity)
    if (nextStatus) nextParams.set('status', nextStatus)
    if (
      currentPage > 1 &&
      nextQuery.trim() === query.trim() &&
      nextCategory === selectedCategory &&
      nextCity.trim() === selectedCity.trim() &&
      nextStatus === selectedStatus
    ) {
      nextParams.set('page', String(currentPage))
    }
    setSearchParams(nextParams)
  }

  function changePage(nextPage) {
    const nextParams = new URLSearchParams(searchParams)
    if (nextPage === 1) nextParams.delete('page')
    else nextParams.set('page', String(nextPage))
    setSearchParams(nextParams)
  }

  function retry() {
    setFilterReloadKey((key) => key + 1)
  }

  return (
    <section aria-labelledby="explore-events-title">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold text-teal-700">Cari kegiatanmu</p>
        <h1 id="explore-events-title" className="mt-2 text-3xl tracking-tight sm:text-4xl">Jelajahi Event</h1>
        <p className="leading-7">Temukan event gratis dari kampus dan komunitas pilihanmu.</p>
      </header>

      <div className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="event-search">Cari berdasarkan judul event</Label>
          <Input
            id="event-search"
            type="search"
            value={query}
            onChange={(event) => updateFilters(event.target.value, selectedCategory, selectedCity, selectedStatus)}
            placeholder="Cari judul event..."
            className="min-h-11 bg-white"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-category">Filter kategori</Label>
          <select
            id="event-category"
            value={selectedCategory}
            onChange={(event) => updateFilters(query, event.target.value, selectedCity, selectedStatus)}
            className="min-h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-900 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="">Semua kategori</option>
            {EVENT_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-city">Filter kota</Label>
          <Input
            id="event-city"
            type="search"
            value={selectedCity}
            onChange={(event) => updateFilters(query, selectedCategory, event.target.value, selectedStatus)}
            placeholder="Semua kota"
            className="min-h-11 bg-white"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-status">Status event</Label>
          <select
            id="event-status"
            value={selectedStatus}
            onChange={(event) => updateFilters(query, selectedCategory, selectedCity, event.target.value)}
            className="min-h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-900 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="">Semua status</option>
            <option value="upcoming">Akan datang</option>
            <option value="past">Sudah lewat</option>
          </select>
        </div>
      </div>

      {loading && <p role="status" className="mt-6 rounded-xl border border-slate-200 bg-white p-6">Memuat event...</p>}
      {!loading && error && <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
        <p>{error}</p>
        <Button type="button" variant="outline" onClick={retry} className="mt-4 min-h-11 bg-white">Coba lagi</Button>
      </div>}
      {!loading && !error && (events.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">{hasActiveFilters ? 'Event tidak ditemukan' : 'Belum ada event'}</h2>
          <p className="mt-2">{hasActiveFilters ? 'Coba gunakan kata kunci atau filter lain.' : 'Belum ada event untuk ditampilkan.'}</p>
          {hasActiveFilters && <Button type="button" variant="outline" onClick={() => updateFilters('', '', '', '')} className="mt-5 min-h-11">Reset filter</Button>}
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm text-slate-600">{pagination.total} event ditemukan</p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event) => <EventCard key={event.id} event={event} />)}
          </div>
          {pagination.total > pagination.limit && (
            <nav aria-label="Pagination daftar event" className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={loading || currentPage <= 1}
                onClick={() => changePage(currentPage - 1)}
                className="min-h-11 bg-white"
              >
                Sebelumnya
              </Button>
              <p aria-live="polite" className="min-w-32 text-center text-sm text-slate-600">
                Halaman {pagination.page} dari {Math.ceil(pagination.total / pagination.limit)}
              </p>
              <Button
                type="button"
                variant="outline"
                disabled={loading || currentPage >= Math.ceil(pagination.total / pagination.limit)}
                onClick={() => changePage(currentPage + 1)}
                className="min-h-11 bg-white"
              >
                Berikutnya
              </Button>
            </nav>
          )}
        </>
      ))}
    </section>
  )
}
