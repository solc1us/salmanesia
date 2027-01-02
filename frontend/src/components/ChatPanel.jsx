import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/auth.js'
import { Button } from '@/components/ui/button'

const examples = ['Event apa yang masih tersedia?', 'Bagaimana cara daftar event?', 'Di mana tiket saya?']

export default function ChatPanel() {
  const { request } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(null)
  const log = useRef(null)

  useEffect(() => () => active.current?.abort(), [])

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [messages, pending])

  function clearChat() {
    active.current?.abort()
    active.current = null
    setMessages([])
    setInput('')
    setError('')
    setPending(false)
  }

  async function send(event) {
    event.preventDefault()
    const message = input.trim()
    if (!message || active.current) return
    const controller = new AbortController()
    active.current = controller
    const history = messages.slice(-10).map(({ role, content }) => ({
      role, content: content.slice(0, 1000),
    }))
    setError('')
    setPending(true)
    setInput('')
    setMessages([...messages, { role: 'user', content: message }])
    try {
      const { reply } = await request('/chat', {
        method: 'POST', body: { message, history }, signal: controller.signal,
      })
      if (controller.signal.aborted) return
      if (typeof reply !== 'string' || !reply.trim()) throw new Error('Empty reply')
      setMessages((current) => [...current, { role: 'assistant', content: reply }])
    } catch (err) {
      if (controller.signal.aborted) return
      setMessages(messages)
      setInput(message)
      const errors = {
        400: 'Periksa pesanmu. Gunakan 1–1.000 karakter.',
        401: 'Sesi berakhir. Silakan masuk lagi.',
        403: 'Akun ini tidak memiliki akses ke chat.',
        429: 'Tunggu tiga detik sebelum mengirim pesan lagi.',
      }
      setError(errors[err.status] || 'Salma AI belum bisa menjawab. Coba lagi nanti.')
    } finally {
      if (active.current === controller) {
        active.current = null
        setPending(false)
      }
    }
  }

  return (
    <div className="mt-5 space-y-3 rounded-xl border border-teal-100 bg-white p-4">
      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {examples.map((question) => (
            <Button key={question} type="button" variant="outline" className="h-auto whitespace-normal" onClick={() => setInput(question)}>
              {question}
            </Button>
          ))}
        </div>
      )}
      <div ref={log} role="log" aria-label="Percakapan dengan Salma AI" className="max-h-80 space-y-2 overflow-auto">
        {messages.map((entry, index) => (
          <div key={index} className={entry.role === 'user' ? 'ml-auto w-fit max-w-[90%] rounded-xl bg-teal-800 p-3' : 'w-fit max-w-[90%] rounded-xl bg-slate-100 p-3'}>
            <p className={`text-xs font-semibold ${entry.role === 'user' ? 'text-white' : ''}`}>{entry.role === 'user' ? 'Kamu' : 'Salma AI'}</p>
            <p className={`mt-1 whitespace-pre-wrap break-words text-sm ${entry.role === 'user' ? 'text-white' : ''}`}>{entry.content}</p>
          </div>
        ))}
        {pending && <p role="status" className="text-sm text-teal-800">Salma sedang menjawab...</p>}
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <form onSubmit={send} className="flex flex-wrap gap-2">
        <input aria-label="Pertanyaan untuk Salma AI" placeholder="Tulis pertanyaan..." maxLength={1000}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={input} onChange={(event) => setInput(event.target.value)} disabled={pending} />
        <Button type="submit" disabled={pending || !input.trim()}>Kirim</Button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">Jangan kirim data pribadi atau kode tiket. Riwayat hilang saat chat ditutup.</p>
        <Button type="button" variant="ghost" size="sm" onClick={clearChat}>Hapus percakapan</Button>
      </div>
    </div>
  )
}
