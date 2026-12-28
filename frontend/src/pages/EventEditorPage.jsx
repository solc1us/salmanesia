import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../context/auth.js'
import { apiRequest } from '../lib/api.js'
import { todayInJakarta } from '../lib/ticketing-time.js'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import GenerateDescriptionButton from '../components/GenerateDescriptionButton.jsx'

const categories = ['Seminar', 'Workshop', 'Musik', 'Olahraga', 'Seni', 'Kuliner', 'Sosial', 'Kompetisi', 'Komunitas', 'Lainnya']
const emptyForm = {
  title: '', category: '', description: '', location: '', city: '',
  date: '', startTime: '', image: '', capacity: '100',
}

export default function EventEditorPage() {
  const { eventId } = useParams()
  return <EventEditorForm key={eventId ?? 'new'} eventId={eventId} />
}

function EventEditorForm({ eventId }) {
  const navigate = useNavigate()
  const { request } = useAuth()
  const [form, setForm] = useState(emptyForm)
  const [descriptionPoints, setDescriptionPoints] = useState('')
  const [participantCount, setParticipantCount] = useState(0)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const saveRequest = useRef(null)
  const [detailAttempt, setDetailAttempt] = useState(0)
  const [detailState, setDetailState] = useState({ key: null, error: null })
  const detailKey = eventId ? `${eventId}:${detailAttempt}` : null
  const loading = Boolean(eventId && detailState.key !== detailKey)
  const pageError = detailState.key === detailKey ? detailState.error : null

  useEffect(() => {
    if (!eventId) return
    const controller = new AbortController()
    const requestKey = `${eventId}:${detailAttempt}`

    async function loadEvent() {
      try {
        const event = await apiRequest(`/events/${encodeURIComponent(eventId)}`, {
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        if (!event || typeof event !== 'object' || Array.isArray(event)) {
          throw new Error('Format detail event dari server tidak valid.')
        }
        setForm({
          title: event.title,
          category: event.category,
          description: event.description,
          location: event.location,
          city: event.city,
          date: event.date,
          startTime: event.startTime,
          image: event.image || '',
          capacity: String(event.capacity),
        })
        setParticipantCount(event.registeredCount ?? 0)
        setDetailState({ key: requestKey, error: null })
      } catch (error) {
        if (!controller.signal.aborted) {
          setDetailState({ key: requestKey, error })
        }
      }
    }

    void loadEvent()
    return () => controller.abort()
  }, [eventId, detailAttempt])

  useEffect(() => () => saveRequest.current?.abort(), [])

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    if (saveRequest.current) return
    setFormError('')
    const capacity = Number(form.capacity)
    if (!form.title.trim() || !form.category || !form.description.trim() ||
        !form.location.trim() || !form.city.trim() || !form.date || !form.startTime) {
      setFormError('Lengkapi semua field wajib terlebih dahulu.')
      return
    }
    if (form.date < todayInJakarta()) {
      setFormError('Tanggal event tidak boleh sudah lewat.')
      return
    }
    if (!Number.isSafeInteger(capacity) || capacity <= 0 || capacity > 2_147_483_647) {
      setFormError('Kapasitas harus berupa bilangan bulat positif maksimal 2147483647.')
      return
    }
    if (eventId && capacity < participantCount) {
      setFormError(`Kapasitas tidak boleh kurang dari ${participantCount} peserta yang sudah terdaftar.`)
      return
    }
    if (form.image.trim()) {
      try {
        const url = new URL(form.image.trim())
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error()
      } catch {
        setFormError('Cover image harus berupa URL HTTP atau HTTPS yang valid.')
        return
      }
    }

    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      city: form.city.trim(),
      image: form.image.trim(),
      capacity,
    }
    const controller = new AbortController()
    saveRequest.current = controller
    setSaving(true)
    try {
      const path = eventId ? `/events/${encodeURIComponent(eventId)}` : '/events'
      await request(path, { method: eventId ? 'PATCH' : 'POST', body: payload, signal: controller.signal })
      if (!controller.signal.aborted) navigate('/creator')
    } catch (error) {
      if (!controller.signal.aborted) setFormError(error.message || 'Event gagal disimpan.')
    } finally {
      saveRequest.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  if (loading) return <p role="status" className="rounded-xl border border-slate-200 bg-white p-6">Memuat data event...</p>
  if (pageError?.status === 404) return (
    <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
      <h1>Event tidak ditemukan</h1>
      <p>Event mungkin sudah dihapus atau tautannya tidak valid.</p>
      <Button asChild variant="outline" className="mt-6 min-h-11"><Link to="/creator">Kembali ke dashboard</Link></Button>
    </section>
  )
  if (pageError) return (
    <section className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
      <p role="alert">{pageError.message || 'Data event gagal dimuat.'}</p>
      <Button type="button" variant="outline" onClick={() => setDetailAttempt((attempt) => attempt + 1)} className="mt-4 min-h-11 bg-white">Coba lagi</Button>
    </section>
  )

  const fieldClass = 'mt-2 min-h-11 w-full rounded-md border border-input bg-white px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm'
  return (
    <section aria-labelledby="editor-title" className="mx-auto max-w-3xl">
      <Button asChild variant="ghost" className="mb-4 min-h-11"><Link to="/creator">← Kembali ke dashboard</Link></Button>
      <h1 id="editor-title" className="tracking-tight">{eventId ? 'Edit Event' : 'Buat Event'}</h1>
      <p className="mb-8 leading-7">{eventId ? 'Perbarui informasi event.' : 'Isi informasi untuk membuat event baru.'}</p>

      {formError && <p id="event-form-error" role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{formError}</p>}
      <Card className="gap-0 py-0 shadow-none">
        <form onSubmit={submit} aria-describedby={formError ? 'event-form-error' : undefined} className="space-y-5 p-5 sm:p-8">
          <div>
            <Label htmlFor="title">Judul event *</Label>
            <Input id="title" name="title" value={form.title} onChange={change} required maxLength={120} className={fieldClass} />
          </div>
          <div>
            <Label htmlFor="category">Kategori *</Label>
            <select id="category" name="category" value={form.category} onChange={change} required className={fieldClass}>
              <option value="">Pilih kategori</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </div>
          <div>
            <Label htmlFor="description-points">Poin utama untuk draf AI *</Label>
            <textarea
              id="description-points"
              value={descriptionPoints}
              onChange={(event) => setDescriptionPoints(event.target.value)}
              rows={3}
              placeholder="Contoh: materi praktis, narasumber berpengalaman, sertifikat peserta"
              className={fieldClass}
            />
            <p className="mt-1 text-xs text-slate-500">Poin ini hanya dikirim saat membuat draf dan tidak disimpan sebagai data event.</p>
          </div>
          <GenerateDescriptionButton
            title={form.title}
            category={form.category}
            location={form.location}
            points={descriptionPoints}
            onGenerated={(description) => setForm((current) => ({ ...current, description }))}
          />
          <div>
            <Label htmlFor="description">Deskripsi *</Label>
            <textarea id="description" name="description" value={form.description} onChange={change} required rows={4} className={fieldClass} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="location">Lokasi / venue *</Label>
              <Input id="location" name="location" value={form.location} onChange={change} required className={fieldClass} />
            </div>
            <div>
              <Label htmlFor="city">Kota *</Label>
              <Input id="city" name="city" value={form.city} onChange={change} required className={fieldClass} />
            </div>
            <div>
              <Label htmlFor="date">Tanggal event *</Label>
              <Input id="date" type="date" name="date" min={todayInJakarta()} value={form.date} onChange={change} required className={fieldClass} />
            </div>
            <div>
              <Label htmlFor="startTime">Waktu mulai *</Label>
              <Input id="startTime" type="time" name="startTime" value={form.startTime} onChange={change} required className={fieldClass} />
            </div>
          </div>
          <div>
            <Label htmlFor="image">URL cover image <span className="font-normal text-slate-500">(opsional)</span></Label>
            <Input id="image" type="url" name="image" value={form.image} onChange={change} placeholder="https://..." className={fieldClass} />
          </div>
          <div>
            <Label htmlFor="capacity">Kapasitas peserta *</Label>
            <Input id="capacity" type="number" name="capacity" min={Math.max(1, participantCount)} max={2147483647} step="1" value={form.capacity} onChange={change} required aria-describedby={eventId ? 'capacity-help' : undefined} className={fieldClass} />
            {eventId && <p id="capacity-help" className="mt-2 text-xs">Peserta terdaftar saat ini: {participantCount}.</p>}
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
            <Button asChild variant="outline" className="min-h-11 bg-white"><Link to="/creator">Batal</Link></Button>
            <Button type="submit" disabled={saving} className="min-h-11">
              {saving ? 'Menyimpan...' : eventId ? 'Simpan Perubahan' : 'Buat Event'}
            </Button>
          </div>
        </form>
      </Card>
    </section>
  )
}
