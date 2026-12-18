import { formatDuration, SLA_LABELS, type Sla } from '../lib/sla'
import type { Priority, Status } from '../lib/types'

const PRIORITY_ICON: Record<Priority, string> = { Critical: '▲▲', High: '▲', Normal: '■', Low: '▼' }

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`badge priority-${priority.toLowerCase()}`}>
      <span aria-hidden="true" className="badge-icon">
        {PRIORITY_ICON[priority]}
      </span>
      {priority}
    </span>
  )
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge status-${status.split(' ')[0].toLowerCase()}`}>{status}</span>
}

const SLA_ICON = { met: '✓', missed: '✕', 'on-track': '●', 'at-risk': '!', breached: '✕' } as const

export function SlaBadge({ sla, compact = false }: { sla: Sla; compact?: boolean }) {
  const open = sla.state === 'on-track' || sla.state === 'at-risk' || sla.state === 'breached'
  const detail = open
    ? sla.remaining < 0
      ? `${formatDuration(sla.remaining)} over`
      : `${formatDuration(sla.remaining)} left`
    : undefined
  return (
    <span className={`sla sla-${sla.state}`}>
      <span aria-hidden="true" className="sla-icon">
        {SLA_ICON[sla.state]}
      </span>
      {compact && detail ? detail : SLA_LABELS[sla.state]}
      {!compact && detail && <span className="sla-detail"> · {detail}</span>}
    </span>
  )
}
