import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import EventCard from '../components/EventCard.jsx'
import { apiRequest } from '../lib/api.js'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedCategory = searchParams.get('category') ?? ''
  const selectedCity = searchParams.get('city') ?? ''
  const selectedStatus = searchParams.get('status') ?? ''
  const query = searchParams.get('q') ?? ''
  const [debouncedFilters, setDebouncedFilters] = useState(() => ({
    search: searchParams.get('q')?.trim() ?? '',
    category: selectedCategory,
    city: selectedCity,
    status: selectedStatus,
  }))
  const [allEvents, setAllEvents] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [baseReloadKey, setBaseReloadKey] = useState(0)
  const [filterReloadKey, setFilterReloadKey] = useState(0)
  const hasActiveFilters = Boolean(
    query.trim() || selectedCategory || selectedCity || selectedStatus,
  )
  const activeRequest = useRef(null)
  const hasActiveFiltersRef = useRef(hasActiveFilters)

  useEffect(() => {
    hasActiveFiltersRef.current = hasActiveFilters
  }, [hasActiveFilters])

  useEffect(() => {
    const controller = new AbortController()

    async function loadAllEvents() {
      try {
        const result = await apiRequest('/events', { signal: controller.signal })
        if (!Array.isArray(result)) {
          throw new Error('Format daftar event dari server tidak valid.')
        }
        setAllEvents(result)
        setEvents(result)
        setError('')
        if (!hasActiveFiltersRef.current) setLoading(false)
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Event gagal dimuat.')
          setLoading(false)
        }
      }
    }

    void loadAllEvents()
    return () => controller.abort()
  }, [baseReloadKey])

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedFilters({
        search: query.trim(),
        category: selectedCategory,
        city: selectedCity,
        status: selectedStatus,
      })
    }, 350)

    return () => clearTimeout(timeout)
  }, [query, selectedCategory, selectedCity, selectedStatus])

  useEffect(() => {
    if (allEvents === null) return
    const { search, category, city, status } = debouncedFilters
    if (!search && !category && !city && !status) return

    const controller = new AbortController()
    activeRequest.current = controller
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (category) params.set('category', category)
    if (city) params.set('city', city)
    if (status) params.set('status', status)

    async function loadFilteredEvents() {
      try {
        const result = await apiRequest(`/events?${params.toString()}`, {
          signal: controller.signal,
        })
        if (!Array.isArray(result)) {
          throw new Error('Format hasil filter event dari server tidak valid.')
        }
        setEvents(result)
        setError('')
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Filter event gagal dimuat.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadFilteredEvents()
    return () => controller.abort()
  }, [allEvents, debouncedFilters, filterReloadKey])

  const categories = useMemo(
    () => [...new Set((allEvents ?? []).map((event) => event.category))],
    [allEvents],
  )
  const cities = useMemo(
    () => [...new Set((allEvents ?? []).map((event) => event.city))].sort(),
    [allEvents],
  )

  function updateFilters(nextQuery, nextCategory, nextCity, nextStatus) {
    const nextParams = new URLSearchParams()
    if (nextQuery.trim()) nextParams.set('q', nextQuery)
    if (nextCategory) nextParams.set('category', nextCategory)
    if (nextCity) nextParams.set('city', nextCity)
    if (nextStatus) nextParams.set('status', nextStatus)
    setSearchParams(nextParams)

    activeRequest.current?.abort()
    if (allEvents === null) {
      if (error) setBaseReloadKey((key) => key + 1)
      setLoading(true)
      setError('')
      return
    }
    if (nextQuery.trim() || nextCategory || nextCity || nextStatus) {
      setLoading(true)
      setError('')
    } else {
      setEvents(allEvents ?? [])
      setLoading(false)
      setError('')
    }
  }

  function retry() {
    setLoading(true)
    setError('')
    if (allEvents === null) setBaseReloadKey((key) => key + 1)
    else setFilterReloadKey((key) => key + 1)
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
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="event-city">Filter kota</Label>
          <select
            id="event-city"
            value={selectedCity}
            onChange={(event) => updateFilters(query, selectedCategory, event.target.value, selectedStatus)}
            className="min-h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-900 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="">Semua kota</option>
            {cities.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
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
      {error && <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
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
          <p className="mt-6 text-sm text-slate-600">{events.length} event ditemukan</p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event) => <EventCard key={event.id} event={event} />)}
          </div>
        </>
      ))}
    </section>
  )
}
