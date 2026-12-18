import { useMemo } from 'react'
import { Link } from 'react-router'
import { BarList } from '../components/BarList'
import { SlaBadge, PriorityBadge } from '../components/Badges'
import { KpiTile } from '../components/KpiTile'
import { VolumeChart } from '../components/VolumeChart'
import { AGENTS, agentName } from '../lib/data'
import { computeKpis, dailyVolume, openByOwner, openByPriority, openByStatus } from '../lib/metrics'
import { slaFor } from '../lib/sla'
import { useStore } from '../lib/store'

export function Dashboard() {
  const { state, now } = useStore()
  const { cases } = state
  const kpis = useMemo(() => computeKpis(cases, now), [cases, now])
  const volume = useMemo(() => dailyVolume(cases, now, 30), [cases, now])
  const urgent = useMemo(
    () =>
      cases
        .filter((c) => c.status !== 'Resolved')
        .map((c) => ({ c, sla: slaFor(c, now) }))
        .filter(({ sla }) => sla.state !== 'on-track')
        .sort((a, b) => a.sla.remaining - b.sla.remaining)
        .slice(0, 5),
    [cases, now],
  )

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Support overview</h1>
          <p className="muted">Live view of the case queue. Click any number to see the cases behind it.</p>
        </div>
        <Link to="/cases/new" className="button primary">
          New case
        </Link>
      </header>

      <section className="kpis" aria-label="Key numbers">
        <KpiTile label="Open cases" value={kpis.open} note={`${kpis.unassigned} unassigned`} to="/cases?status=open" />
        <KpiTile
          label="SLA breached"
          value={kpis.breached}
          note="open and past due"
          to="/cases?sla=breached"
          tone={kpis.breached ? 'critical' : undefined}
        />
        <KpiTile label="At risk" value={kpis.atRisk} note="due soon" to="/cases?sla=at-risk" tone={kpis.atRisk ? 'warning' : undefined} />
        <KpiTile label="Resolved, last 7 days" value={kpis.resolvedLast7} to="/cases?status=Resolved" />
        <KpiTile
          label="Median time to resolve"
          value={kpis.medianResolutionHours === null ? '–' : `${kpis.medianResolutionHours.toFixed(1)} h`}
          note="last 30 days"
        />
        <KpiTile
          label="SLA met"
          value={kpis.slaMetRate === null ? '–' : `${Math.round(kpis.slaMetRate * 100)}%`}
          note="last 30 days"
          tone={kpis.slaMetRate !== null && kpis.slaMetRate >= 0.8 ? 'good' : undefined}
        />
      </section>

      <div className="grid">
        <section className="card span-2" aria-labelledby="volume-title">
          <h2 id="volume-title">Cases created vs resolved, last 30 days</h2>
          <VolumeChart points={volume} />
        </section>

        <section className="card" aria-labelledby="urgent-title">
          <h2 id="urgent-title">Needs attention</h2>
          {urgent.length ? (
            <ul className="urgent">
              {urgent.map(({ c, sla }) => (
                <li key={c.id}>
                  <Link to={`/cases/${c.id}`}>
                    <span className="urgent-top">
                      <span className="mono">{c.id}</span>
                      <SlaBadge sla={sla} compact />
                    </span>
                    <span className="urgent-subject">{c.subject}</span>
                    <span className="muted small">
                      {c.account} · {agentName(c.ownerId)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">Nothing at risk. Nice.</p>
          )}
        </section>

        <section className="card" aria-labelledby="status-title">
          <h2 id="status-title">Open by status</h2>
          <BarList
            label="Open cases by status"
            bars={openByStatus(cases).map((b) => ({ ...b, to: `/cases?status=${encodeURIComponent(b.label)}` }))}
          />
        </section>

        <section className="card" aria-labelledby="priority-title">
          <h2 id="priority-title">Open by priority</h2>
          <BarList
            label="Open cases by priority"
            bars={openByPriority(cases).map((b) => ({ ...b, to: `/cases?status=open&priority=${b.label}` }))}
          />
          <p className="muted small legend-note">
            SLA targets: <PriorityBadge priority="Critical" /> 4h · <PriorityBadge priority="High" /> 8h ·{' '}
            <PriorityBadge priority="Normal" /> 24h · <PriorityBadge priority="Low" /> 72h
          </p>
        </section>

        <section className="card" aria-labelledby="owner-title">
          <h2 id="owner-title">Open by owner</h2>
          <BarList
            label="Open cases by owner"
            bars={openByOwner(cases, AGENTS).map((b) => {
              const id = AGENTS.find((a) => a.name === b.label)?.id ?? 'none'
              return { ...b, to: `/cases?status=open&owner=${id}` }
            })}
          />
        </section>
      </div>
    </div>
  )
}
