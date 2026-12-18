import { HOUR, SLA_HOURS, type Case } from './types'

export type SlaState = 'met' | 'missed' | 'on-track' | 'at-risk' | 'breached'

export interface Sla {
  state: SlaState
  dueAt: number
  /** Milliseconds left until the due time (negative once breached). Open cases only. */
  remaining: number
}

export const dueAt = (c: Pick<Case, 'createdAt' | 'priority'>) => c.createdAt + SLA_HOURS[c.priority] * HOUR

/**
 * Work out a case's SLA position. Open cases are "at risk" in the last quarter of
 * their window or the last 2 hours, whichever is longer.
 */
export function slaFor(c: Case, now: number): Sla {
  const due = dueAt(c)
  if (c.resolvedAt !== null) {
    return { state: c.resolvedAt <= due ? 'met' : 'missed', dueAt: due, remaining: due - c.resolvedAt }
  }
  const remaining = due - now
  const window = SLA_HOURS[c.priority] * HOUR
  const riskZone = Math.max(window / 4, 2 * HOUR)
  const state = remaining < 0 ? 'breached' : remaining <= riskZone ? 'at-risk' : 'on-track'
  return { state, dueAt: due, remaining }
}

export const SLA_LABELS: Record<SlaState, string> = {
  met: 'SLA met',
  missed: 'SLA missed',
  'on-track': 'On track',
  'at-risk': 'At risk',
  breached: 'Breached',
}

/** "3h 20m", "2d 4h", "45m" – compact duration for SLA countdowns. */
export function formatDuration(ms: number): string {
  const abs = Math.abs(ms)
  const mins = Math.floor(abs / 60000)
  const days = Math.floor(mins / 1440)
  const hours = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  if (days) return `${days}d ${hours}h`
  if (hours) return `${hours}h ${m}m`
  return `${m}m`
}
