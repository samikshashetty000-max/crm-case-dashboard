import { slaFor } from './sla'
import { DAY, PRIORITIES, STATUSES, type Case, type Priority, type Status } from './types'

export interface Kpis {
  open: number
  breached: number
  atRisk: number
  unassigned: number
  resolvedLast7: number
  /** Median hours to resolve, over cases resolved in the last 30 days. */
  medianResolutionHours: number | null
  /** Share of cases resolved in the last 30 days that met SLA (0–1). */
  slaMetRate: number | null
}

const median = (values: number[]) => {
  if (!values.length) return null
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export function computeKpis(cases: Case[], now: number): Kpis {
  const open = cases.filter((c) => c.status !== 'Resolved')
  const states = open.map((c) => slaFor(c, now).state)
  const recent = cases.filter((c) => c.resolvedAt !== null && c.resolvedAt >= now - 30 * DAY)
  return {
    open: open.length,
    breached: states.filter((s) => s === 'breached').length,
    atRisk: states.filter((s) => s === 'at-risk').length,
    unassigned: open.filter((c) => !c.ownerId).length,
    resolvedLast7: cases.filter((c) => c.resolvedAt !== null && c.resolvedAt >= now - 7 * DAY).length,
    medianResolutionHours: median(recent.map((c) => (c.resolvedAt! - c.createdAt) / 3600000)),
    slaMetRate: recent.length ? recent.filter((c) => slaFor(c, now).state === 'met').length / recent.length : null,
  }
}

export interface DayPoint {
  /** Start of the day (local time). */
  day: number
  created: number
  resolved: number
}

const startOfDay = (t: number) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Cases created and resolved per day for the last `days` days, oldest first. */
export function dailyVolume(cases: Case[], now: number, days = 30): DayPoint[] {
  const today = startOfDay(now)
  const points: DayPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    points.push({ day: d.getTime(), created: 0, resolved: 0 })
  }
  const index = new Map(points.map((p, i) => [p.day, i]))
  for (const c of cases) {
    const ci = index.get(startOfDay(c.createdAt))
    if (ci !== undefined) points[ci].created++
    if (c.resolvedAt !== null) {
      const ri = index.get(startOfDay(c.resolvedAt))
      if (ri !== undefined) points[ri].resolved++
    }
  }
  return points
}

export function openByStatus(cases: Case[]): { label: Status; value: number }[] {
  return STATUSES.filter((s) => s !== 'Resolved').map((s) => ({ label: s, value: cases.filter((c) => c.status === s).length }))
}

export function openByPriority(cases: Case[]): { label: Priority; value: number }[] {
  const open = cases.filter((c) => c.status !== 'Resolved')
  return PRIORITIES.map((p) => ({ label: p, value: open.filter((c) => c.priority === p).length }))
}

export function openByOwner(cases: Case[], agents: { id: string; name: string }[]) {
  const open = cases.filter((c) => c.status !== 'Resolved')
  return [
    ...agents.map((a) => ({ label: a.name, value: open.filter((c) => c.ownerId === a.id).length })),
    { label: 'Unassigned', value: open.filter((c) => !c.ownerId).length },
  ].sort((a, b) => b.value - a.value)
}
