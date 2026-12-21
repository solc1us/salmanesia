const baseUrl = (import.meta.env?.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '')

// Pass a relative path such as /events. Only JSON requests are supported.
export async function apiRequest(path, { method = 'GET', body, token, signal, onUnauthorized } = {}) {
  if (!path.startsWith('/') || path.startsWith('//')) {
    throw new TypeError('Gunakan path API relatif yang diawali satu garis miring.')
  }
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = 'Bearer ' + token
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(baseUrl + path, {
    method, headers, signal,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (response.status === 204) return null
  if (response.status === 401 && token) onUnauthorized?.(token)

  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message
    const error = new Error(message || 'Respons API tidak sesuai (HTTP ' + response.status + ').')
    error.status = response.status
    throw error
  }
  return data
}
