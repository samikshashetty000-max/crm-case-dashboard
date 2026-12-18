import type { ReactNode } from 'react'
import { Link } from 'react-router'

interface Props {
  label: string
  value: ReactNode
  note?: ReactNode
  to?: string
  tone?: 'critical' | 'warning' | 'good'
}

export function KpiTile({ label, value, note, to, tone }: Props) {
  const body = (
    <>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      {note && <span className="kpi-note">{note}</span>}
    </>
  )
  const className = `kpi${tone ? ` kpi-${tone}` : ''}`
  return to ? (
    <Link to={to} className={`${className} kpi-link`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  )
}
