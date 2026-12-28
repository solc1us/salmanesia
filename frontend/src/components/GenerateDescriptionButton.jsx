import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/auth.js'
import { Button } from '@/components/ui/button'

// EventEditor supplies the form values. Only its Save button persists the event.
export default function GenerateDescriptionButton({ title, category, location, points, onGenerated }) {
  const { user, request } = useAuth()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(null)

  useEffect(() => {
    return () => active.current?.abort()
  }, [title, category, location, points, user?.id, user?.role])

  if (user?.role !== 'ADMIN') return null

  async function generate() {
    if (active.current) return
    const body = { title, category, location, points }
    if (Object.values(body).some((value) => !value?.trim())) {
      setError('Isi judul, kategori, lokasi, dan poin utama terlebih dahulu.')
      return
    }

    const controller = new AbortController()
    active.current = controller
    setError('')
    setPending(true)
    try {
      const { description } = await request('/events/generate-description', {
        method: 'POST', body, signal: controller.signal,
      })
      if (controller.signal.aborted) return
      if (typeof description !== 'string' || !description.trim()) throw new Error('Empty draft')
      onGenerated(description.trim())
    } catch (err) {
      if (controller.signal.aborted) return
      const errors = {
        400: 'Periksa kembali data event dan poin utama.',
        401: 'Sesi berakhir. Silakan masuk lagi.',
        403: 'Hanya admin yang dapat membuat draf.',
        429: 'Tunggu tiga detik sebelum mencoba lagi.',
      }
      setError(errors[err.status] || 'Draf gagal dibuat. Kamu tetap bisa menulis deskripsi sendiri.')
    } finally {
      active.current = null
      setPending(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" disabled={pending} onClick={generate}>
        {pending ? 'Membuat draf...' : 'Buat draf dengan Salma AI'}
      </Button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  )
}
