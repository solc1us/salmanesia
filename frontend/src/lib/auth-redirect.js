import { matchPath } from 'react-router'

const publicTargets = ['/', '/events', '/events/:eventId']
const adminTargets = ['/creator', '/creator/events/new', '/creator/events/:eventId/edit', '/creator/events/:eventId/participants']

export function getAuthRedirect(from, role) {
  const fallback = role === 'ADMIN' ? '/creator' : '/tickets'
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//') || from.includes('\\')) {
    return fallback
  }

  // Match the same pathname the browser will navigate to, not a raw string prefix.
  const base = 'https://salmanesia.invalid'
  let target
  try {
    target = new URL(from, base)
  } catch {
    return fallback
  }
  if (target.origin !== base || target.pathname !== from.split(/[?#]/, 1)[0]) return fallback

  const allowed = [...publicTargets, ...(role === 'ADMIN' ? adminTargets : ['/tickets'])]
  return allowed.some((path) => matchPath(path, target.pathname))
    ? target.pathname + target.search + target.hash
    : fallback
}
