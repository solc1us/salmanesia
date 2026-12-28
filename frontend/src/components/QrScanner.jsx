import { useLayoutEffect, useRef, useState } from 'react'

export default function QrScanner({ onScan, disabled = false }) {
  // Check-in replaces the active scanner, releasing its resources and resetting its UI.
  return <ScannerControls key={String(disabled)} onScan={onScan} disabled={disabled} />
}

function ScannerControls({ onScan, disabled }) {
  const [cameraStatus, setCameraStatus] =
    useState('idle')

  const [imageBusy, setImageBusy] =
    useState(false)

  const [message, setMessage] =
    useState('')

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const timerRef = useRef(null)

  const operationRef = useRef(0)
  const busyRef = useRef(false)

  const latestScan = useRef(onScan)

  useLayoutEffect(() => {
    latestScan.current = onScan
  }, [onScan])

  // Menghentikan kamera saat komponen ditutup.
  useLayoutEffect(() => {
    return () => {
      operationRef.current += 1

      busyRef.current = false

      clearTimeout(timerRef.current)

      streamRef.current
        ?.getTracks()
        .forEach((track) => track.stop())

      streamRef.current = null
    }
  }, [])

  function stopCamera() {
    operationRef.current += 1

    busyRef.current = false

    clearTimeout(timerRef.current)

    streamRef.current
      ?.getTracks()
      .forEach((track) => track.stop())

    streamRef.current = null

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    setCameraStatus('idle')
    setImageBusy(false)
  }

  async function startCamera() {
    if (
      disabled ||
      busyRef.current
    ) {
      return
    }

    const video = videoRef.current

    if (!video) {
      return
    }

    setMessage('')

    if (!('BarcodeDetector' in window)) {
      setMessage(
        'Browser tidak mendukung QR Scanner. Gunakan input tiket manual.'
      )

      return
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage(
        'Kamera tidak tersedia. Gunakan localhost atau HTTPS.'
      )

      return
    }

    const operation = ++operationRef.current

    busyRef.current = true

    setCameraStatus('starting')

    const isCurrent = () =>
      operationRef.current === operation

    try {
      const detector =
        new window.BarcodeDetector({
          formats: ['qr_code'],
        })

      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
          },
          audio: false,
        })

      if (!isCurrent()) {
        stream
          .getTracks()
          .forEach((track) => track.stop())

        return
      }

      streamRef.current = stream

      video.srcObject = stream

      await video.play()

      if (!isCurrent()) {
        return
      }

      setCameraStatus('active')

      async function scanFrame() {
        if (!isCurrent()) {
          return
        }

        try {
          if (video.readyState >= 2) {
            const results =
              await detector.detect(video)

            if (!isCurrent()) {
              return
            }

            if (
              results.length > 0 &&
              results[0].rawValue
            ) {
              const ticketId =
                results[0].rawValue

              stopCamera()

              await latestScan.current(ticketId)

              return
            }
          }

          if (isCurrent()) {
            timerRef.current = setTimeout(
              scanFrame,
              350
            )
          }
        } catch {
          if (!isCurrent()) {
            return
          }

          stopCamera()

          setMessage(
            'Gagal membaca QR dari kamera.'
          )
        }
      }

      void scanFrame()
    } catch {
      if (!isCurrent()) {
        return
      }

      stopCamera()

      setMessage(
        'Tidak dapat membuka kamera. Periksa izin browser.'
      )
    }
  }

  async function handleImageUpload(event) {
    const file = event.target.files?.[0]

    event.target.value = ''

    if (
      !file ||
      disabled ||
      imageBusy ||
      (
        busyRef.current &&
        cameraStatus === 'idle'
      )
    ) {
      return
    }

    stopCamera()

    setMessage('')

    if (
      !('BarcodeDetector' in window) ||
      !('createImageBitmap' in window)
    ) {
      setMessage(
        'Browser tidak mendukung scan gambar QR. Gunakan input manual.'
      )

      return
    }

    const operation = ++operationRef.current

    busyRef.current = true

    setImageBusy(true)

    let imageBitmap

    try {
      const detector =
        new window.BarcodeDetector({
          formats: ['qr_code'],
        })

      imageBitmap =
        await createImageBitmap(file)

      if (operationRef.current !== operation) {
        return
      }

      const results =
        await detector.detect(imageBitmap)

      if (operationRef.current !== operation) {
        return
      }

      if (!results[0]?.rawValue) {
        setMessage(
          'QR tidak ditemukan pada gambar.'
        )
      } else {
        const ticketId =
          results[0].rawValue

        stopCamera()

        await latestScan.current(ticketId)
      }
    } catch {
      if (operationRef.current === operation) {
        setMessage(
          'Gambar gagal dibaca. Pilih gambar QR lain.'
        )
      }
    } finally {
      imageBitmap?.close()

      if (operationRef.current === operation) {
        busyRef.current = false
        setImageBusy(false)
      }
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Arahkan QR Code tiket ke kamera atau pilih
        gambar QR dari perangkat.
      </p>

      <video
        ref={videoRef}
        className={`w-full rounded-xl bg-slate-900 ${
          cameraStatus === 'idle'
            ? 'hidden'
            : 'block'
        }`}
        muted
        playsInline
        aria-label="Kamera pemindai QR"
      />

      <div className="flex flex-wrap gap-3">
        {cameraStatus === 'idle' ? (
          <button
            type="button"
            onClick={startCamera}
            disabled={disabled || imageBusy}
            className="rounded-lg bg-teal-700 px-4 py-2 text-white hover:bg-teal-800"
          >
            Buka Kamera
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCamera}
            className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
          >
            Tutup Kamera
          </button>
        )}
      </div>

      <div>
        <label
          htmlFor="qr-image"
          className="mb-2 block text-sm font-medium"
        >
          Scan QR dari Gambar
        </label>

        <input
          id="qr-image"
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          disabled={disabled || imageBusy}
          className="w-full rounded-lg border border-slate-300 p-2 text-sm"
        />
      </div>

      {cameraStatus === 'starting' && (
        <p
          role="status"
          className="text-sm text-slate-600"
        >
          Meminta izin kamera...
        </p>
      )}

      {cameraStatus === 'active' && (
        <p
          role="status"
          className="text-sm text-teal-700"
        >
          Kamera aktif. Silakan arahkan QR Code.
        </p>
      )}

      {imageBusy && (
        <p
          role="status"
          className="text-sm text-slate-600"
        >
          Membaca gambar QR...
        </p>
      )}

      {disabled && (
        <p
          role="status"
          className="text-sm text-slate-600"
        >
          Memproses check-in...
        </p>
      )}

      {message && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {message}
        </p>
      )}
    </div>
  )
}
