import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/Badges'
import { AGENTS } from '../lib/data'
import { formatDateTime, timeAgo } from '../lib/format'
import { slaFor } from '../lib/sla'
import { useStore } from '../lib/store'
import { PRIORITIES, STATUSES, type Priority, type Status } from '../lib/types'

const KIND_LABEL = { created: 'Opened', note: 'Note', status: 'Status', owner: 'Assignment', priority: 'Priority' } as const

export function CaseDetail() {
  const { id } = useParams()
  const { state, dispatch, now } = useStore()
  const [note, setNote] = useState('')
  const item = state.cases.find((c) => c.id === id)

  if (!item) {
    return (
      <div className="page">
        <h1>Case not found</h1>
        <p className="muted">There's no case with the ID “{id}”.</p>
        <Link to="/cases">Back to the queue</Link>
      </div>
    )
  }

  const sla = slaFor(item, now)
  const addNote = (e: FormEvent) => {
    e.preventDefault()
    if (!note.trim()) return
    dispatch({ type: 'note', id: item.id, text: note, at: Date.now() })
    setNote('')
  }

  return (
    <div className="page">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/cases">Case queue</Link> <span aria-hidden="true">/</span> <span className="mono">{item.id}</span>
      </nav>
      <header className="case-head">
        <div>
          <h1>{item.subject}</h1>
          <div className="case-tags">
            <span className="mono muted">{item.id}</span>
            <PriorityBadge priority={item.priority} />
            <StatusBadge status={item.status} />
            <SlaBadge sla={sla} />
          </div>
        </div>
      </header>

      <div className="case-grid">
        <section className="card" aria-labelledby="details-title">
          <h2 id="details-title">Details</h2>
          <dl className="details">
            <dt>Account</dt>
            <dd>{item.account}</dd>
            <dt>Contact</dt>
            <dd>
              {item.contact}
              <br />
              <a href={`mailto:${item.contactEmail}`} className="small">
                {item.contactEmail}
              </a>
            </dd>
            <dt>Channel</dt>
            <dd>{item.channel}</dd>
            <dt>Category</dt>
            <dd>{item.category}</dd>
            <dt>Opened</dt>
            <dd>
              {formatDateTime(item.createdAt)} <span className="muted small">({timeAgo(item.createdAt, now)})</span>
            </dd>
            <dt>SLA due</dt>
            <dd>{formatDateTime(sla.dueAt)}</dd>
            {item.resolvedAt && (
              <>
                <dt>Resolved</dt>
                <dd>{formatDateTime(item.resolvedAt)}</dd>
              </>
            )}
          </dl>

          <h3>Description</h3>
          <p>{item.description}</p>

          <div className="case-actions">
            <label>
              <span>Status</span>
              <select
                value={item.status}
                onChange={(e) => dispatch({ type: 'status', id: item.id, status: e.target.value as Status, at: Date.now() })}
              >
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Priority</span>
              <select
                value={item.priority}
                onChange={(e) =>
                  dispatch({ type: 'priority', id: item.id, priority: e.target.value as Priority, at: Date.now() })
                }
              >
                {PRIORITIES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Owner</span>
              <select
                value={item.ownerId ?? ''}
                onChange={(e) => dispatch({ type: 'owner', id: item.id, ownerId: e.target.value || null, at: Date.now() })}
              >
                <option value="">Unassigned</option>
                {AGENTS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="card" aria-labelledby="timeline-title">
          <h2 id="timeline-title">Timeline</h2>
          <form onSubmit={addNote} className="note-form">
            <label htmlFor="note" className="visually-hidden">
              Add a note
            </label>
            <textarea
              id="note"
              rows={3}
              placeholder="Add an internal note…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button type="submit" className="button primary" disabled={!note.trim()}>
              Add note
            </button>
          </form>
          <ol className="timeline">
            {[...item.timeline].reverse().map((ev) => (
              <li key={ev.id} className={`event event-${ev.kind}`}>
                <div className="event-head">
                  <strong>{KIND_LABEL[ev.kind]}</strong>
                  <span className="muted small">
                    {ev.author} · <time dateTime={new Date(ev.at).toISOString()}>{formatDateTime(ev.at)}</time>
                  </span>
                </div>
                <p>{ev.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
