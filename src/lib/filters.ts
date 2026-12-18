import { agentName } from './data'
import { slaFor, type SlaState } from './sla'
import { PRIORITIES, STATUSES, type Case } from './types'

export interface Filters {
  q: string
  /** A status, "open" (anything not resolved) or "" for all. */
  status: string
  priority: string
  /** Agent id, "none" for unassigned, or "" for all. */
  owner: string
  sla: '' | SlaState
  sort: SortKey
  dir: 'asc' | 'desc'
}

export type SortKey = 'id' | 'subject' | 'account' | 'priority' | 'status' | 'owner' | 'due' | 'created'

export const DEFAULT_FILTERS: Filters = { q: '', status: 'open', priority: '', owner: '', sla: '', sort: 'due', dir: 'asc' }

export function filtersFromParams(params: URLSearchParams): Filters {
  const get = <K extends keyof Filters>(key: K) => (params.get(key) ?? DEFAULT_FILTERS[key]) as Filters[K]
  return {
    q: get('q'),
    status: params.has('status') ? get('status') : params.has('sla') ? '' : DEFAULT_FILTERS.status,
    priority: get('priority'),
    owner: get('owner'),
    sla: get('sla'),
    sort: get('sort'),
    dir: get('dir') === 'desc' ? 'desc' : 'asc',
  }
}

export function filtersToParams(f: Filters): URLSearchParams {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(f) as [keyof Filters, string][]) {
    if (value !== DEFAULT_FILTERS[key]) params.set(key, value)
  }
  // An empty status means "all", which differs from the default ("open"), so keep it explicit.
  if (f.status === '' && !f.sla) params.set('status', '')
  return params
}

const rank = <T,>(list: readonly T[], v: T) => list.indexOf(v)

export function applyFilters(cases: Case[], f: Filters, now: number): Case[] {
  const q = f.q.trim().toLowerCase()
  const list = cases.filter((c) => {
    if (f.status === 'open' && c.status === 'Resolved') return false
    if (f.status && f.status !== 'open' && c.status !== f.status) return false
    if (f.priority && c.priority !== f.priority) return false
    if (f.owner === 'none' ? c.ownerId !== null : f.owner && c.ownerId !== f.owner) return false
    if (f.sla && slaFor(c, now).state !== f.sla) return false
    if (q && ![c.id, c.subject, c.account, c.contact, c.contactEmail].some((v) => v.toLowerCase().includes(q))) return false
    return true
  })

  const key = (c: Case): string | number => {
    switch (f.sort) {
      case 'id':
        return c.id
      case 'subject':
        return c.subject
      case 'account':
        return c.account
      case 'priority':
        return rank(PRIORITIES, c.priority)
      case 'status':
        return rank(STATUSES, c.status)
      case 'owner':
        return agentName(c.ownerId)
      case 'created':
        return c.createdAt
      case 'due':
        // Open cases by time left; resolved ones after them.
        return c.resolvedAt === null ? slaFor(c, now).dueAt : Number.MAX_SAFE_INTEGER - c.resolvedAt
    }
  }
  const dir = f.dir === 'asc' ? 1 : -1
  return [...list].sort((a, b) => {
    const ka = key(a)
    const kb = key(b)
    const cmp = typeof ka === 'number' && typeof kb === 'number' ? ka - kb : String(ka).localeCompare(String(kb))
    return cmp * dir || a.id.localeCompare(b.id)
  })
}
