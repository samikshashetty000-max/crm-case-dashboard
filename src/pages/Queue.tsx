import { useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/Badges'
import { AGENTS, agentName } from '../lib/data'
import { applyFilters, DEFAULT_FILTERS, filtersFromParams, filtersToParams, type Filters, type SortKey } from '../lib/filters'
import { timeAgo } from '../lib/format'
import { slaFor } from '../lib/sla'
import { useStore } from '../lib/store'
import { PRIORITIES, STATUSES } from '../lib/types'

const PAGE_SIZE = 20

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'id', label: 'Case' },
  { key: 'subject', label: 'Subject' },
  { key: 'account', label: 'Account' },
  { key: 'priority', label: 'Priority' },
  { key: 'status', label: 'Status' },
  { key: 'owner', label: 'Owner' },
  { key: 'due', label: 'SLA' },
  { key: 'created', label: 'Opened' },
]

export function Queue() {
  const { state, now } = useStore()
  const [params, setParams] = useSearchParams()
  const filters = filtersFromParams(params)
  const page = Math.max(0, Number(params.get('page') ?? 1) - 1)
  const search = useRef<HTMLInputElement>(null)

  const rows = useMemo(() => applyFilters(state.cases, filters, now), [state.cases, filters, now])
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const visible = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  const set = (patch: Partial<Filters>) => setParams(filtersToParams({ ...filters, ...patch }), { replace: true })
  const goTo = (p: number) => {
    const next = filtersToParams(filters)
    if (p > 0) next.set('page', String(p + 1))
    setParams(next)
  }
  const sortBy = (key: SortKey) =>
    set({ sort: key, dir: filters.sort === key && filters.dir === 'asc' ? 'desc' : 'asc' })

  // "/" focuses search, like most queue tools.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const isFiltered = filtersToParams(filters).toString() !== ''

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Case queue</h1>
          <p className="muted">
            {rows.length} {rows.length === 1 ? 'case' : 'cases'}
            {filters.sla && ` · SLA ${filters.sla.replace('-', ' ')}`}
          </p>
        </div>
        <Link to="/cases/new" className="button primary">
          New case
        </Link>
      </header>

      <div className="filters" role="search">
        <input
          ref={search}
          type="search"
          placeholder="Search ID, subject, account, contact  ( / )"
          aria-label="Search cases"
          value={filters.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <select aria-label="Status" value={filters.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="open">All open</option>
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select aria-label="Priority" value={filters.priority} onChange={(e) => set({ priority: e.target.value })}>
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select aria-label="Owner" value={filters.owner} onChange={(e) => set({ owner: e.target.value })}>
          <option value="">Anyone</option>
          <option value="none">Unassigned</option>
          {AGENTS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <select aria-label="SLA" value={filters.sla} onChange={(e) => set({ sla: e.target.value as Filters['sla'] })}>
          <option value="">Any SLA</option>
          <option value="breached">Breached</option>
          <option value="at-risk">At risk</option>
          <option value="on-track">On track</option>
          <option value="met">Met</option>
          <option value="missed">Missed</option>
        </select>
        {isFiltered && (
          <button type="button" className="link" onClick={() => setParams(filtersToParams(DEFAULT_FILTERS))}>
            Clear filters
          </button>
        )}
      </div>

      <div className="table-wrap">
        <table className="queue">
          <thead>
            <tr>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={filters.sort === col.key ? (filters.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  <button type="button" className="sort" onClick={() => sortBy(col.key)}>
                    {col.label}
                    <span aria-hidden="true">{filters.sort === col.key ? (filters.dir === 'asc' ? ' ▲' : ' ▼') : ''}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <tr key={c.id}>
                <td className="mono">
                  <Link to={`/cases/${c.id}`}>{c.id}</Link>
                </td>
                <td className="subject">
                  <Link to={`/cases/${c.id}`}>{c.subject}</Link>
                </td>
                <td>{c.account}</td>
                <td>
                  <PriorityBadge priority={c.priority} />
                </td>
                <td>
                  <StatusBadge status={c.status} />
                </td>
                <td className={c.ownerId ? undefined : 'muted'}>{agentName(c.ownerId)}</td>
                <td>
                  <SlaBadge sla={slaFor(c, now)} compact />
                </td>
                <td className="muted nowrap">{timeAgo(c.createdAt, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p className="empty">No cases match these filters.</p>}
      </div>

      {pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <span className="muted small">
            Page {current + 1} of {pages}
          </span>
          <div>
            <button type="button" className="button" disabled={current === 0} onClick={() => goTo(current - 1)}>
              Previous
            </button>
            <button type="button" className="button" disabled={current >= pages - 1} onClick={() => goTo(current + 1)}>
              Next
            </button>
          </div>
        </nav>
      )}
    </div>
  )
}
