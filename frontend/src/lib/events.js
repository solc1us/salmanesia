/**
 * Remove an event through the authenticated API client.
 * The dashboard owns confirmation and refreshing its event list.
 */
export function deleteEvent(request, eventId) {
  if (typeof request !== 'function') {
    throw new TypeError('request harus berupa fungsi dari useAuth().')
  }
  if (typeof eventId !== 'string' || !eventId.trim()) {
    throw new TypeError('eventId harus berupa string yang tidak kosong.')
  }

  return request(`/events/${encodeURIComponent(eventId)}`, { method: 'DELETE' })
}
