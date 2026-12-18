import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { formatDay } from '../lib/format'
import type { DayPoint } from '../lib/metrics'

const HEIGHT = 300
const PAD = { top: 16, right: 76, bottom: 28, left: 32 }

const SERIES = [
  { key: 'created', label: 'Created', className: 'series-1' },
  { key: 'resolved', label: 'Resolved', className: 'series-2' },
] as const

/** Round the axis top up so the half-way tick is a whole number. */
function niceMax(v: number) {
  const step = v <= 10 ? 2 : v <= 40 ? 10 : 20
  return Math.max(step, Math.ceil(v / step) * step)
}

/** Two-line chart of daily created vs resolved cases, with a crosshair tooltip and a table view. */
export function VolumeChart({ points }: { points: DayPoint[] }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [hover, setHover] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(320, entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const max = niceMax(Math.max(...points.flatMap((p) => [p.created, p.resolved])))
  const innerW = width - PAD.left - PAD.right
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (points.length > 1 ? (i / (points.length - 1)) * innerW : innerW / 2)
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH
  const path = (key: 'created' | 'resolved') =>
    points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join('')
  const ticks = [0, max / 2, max]
  const xTicks = points.map((p, i) => ({ p, i })).filter(({ i }) => i % 7 === (points.length - 1) % 7)

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const rel = (e.clientX - rect.left) / rect.width
    setHover(Math.round(rel * (points.length - 1)))
  }

  const last = points[points.length - 1]
  const hovered = hover !== null ? points[hover] : null
  // Keep end labels apart when the two series finish close together.
  let createdY = y(last.created)
  let resolvedY = y(last.resolved)
  if (Math.abs(createdY - resolvedY) < 16) {
    const mid = (createdY + resolvedY) / 2
    const up = last.created >= last.resolved
    createdY = mid + (up ? -8 : 8)
    resolvedY = mid + (up ? 8 : -8)
  }

  return (
    <div className="chart">
      <div className="chart-head">
        <ul className="legend" aria-label="Series">
          {SERIES.map((s) => (
            <li key={s.key}>
              <span className={`legend-key ${s.className}`} aria-hidden="true" />
              {s.label}
            </li>
          ))}
        </ul>
        <button type="button" className="link" onClick={() => setShowTable((v) => !v)} aria-pressed={showTable}>
          {showTable ? 'Show chart' : 'Show as table'}
        </button>
      </div>

      {showTable ? (
        <div className="table-wrap chart-table">
          <table>
            <caption className="visually-hidden">Cases created and resolved per day</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col" className="num">
                  Created
                </th>
                <th scope="col" className="num">
                  Resolved
                </th>
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.day}>
                  <td>{formatDay(p.day)}</td>
                  <td className="num">{p.created}</td>
                  <td className="num">{p.resolved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={wrap} className="chart-plot">
          <svg
            width="100%"
            height={HEIGHT}
            viewBox={`0 0 ${width} ${HEIGHT}`}
            role="img"
            aria-label={`Cases created and resolved per day over the last ${points.length} days. Today: ${last.created} created, ${last.resolved} resolved.`}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={PAD.left + innerW} y1={y(t)} y2={y(t)} className={t === 0 ? 'axis' : 'gridline'} />
                <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="tick">
                  {t}
                </text>
              </g>
            ))}
            {xTicks.map(({ p, i }) => (
              <text key={p.day} x={x(i)} y={HEIGHT - 8} textAnchor="middle" className="tick">
                {formatDay(p.day)}
              </text>
            ))}
            {SERIES.map((s) => (
              <path key={s.key} d={path(s.key)} className={`line ${s.className}`} />
            ))}
            <text x={x(points.length - 1) + 8} y={createdY} dy="0.32em" className="end-label">
              Created {last.created}
            </text>
            <text x={x(points.length - 1) + 8} y={resolvedY} dy="0.32em" className="end-label">
              Resolved {last.resolved}
            </text>
            {hovered && hover !== null && (
              <g>
                <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} className="crosshair" />
                {SERIES.map((s) => (
                  <circle key={s.key} cx={x(hover)} cy={y(hovered[s.key])} r={4} className={`dot ${s.className}`} />
                ))}
              </g>
            )}
            <rect
              x={PAD.left}
              y={PAD.top}
              width={innerW}
              height={innerH}
              fill="transparent"
              onPointerMove={onMove}
              onPointerLeave={() => setHover(null)}
            />
          </svg>
          {hovered && hover !== null && (
            <div
              className="tooltip"
              role="status"
              style={{ left: Math.min(x(hover) + 12, width - 150), top: PAD.top }}
            >
              <div className="tooltip-title">{formatDay(hovered.day)}</div>
              {SERIES.map((s) => (
                <div key={s.key} className="tooltip-row">
                  <span className={`tooltip-key ${s.className}`} aria-hidden="true" />
                  <strong>{hovered[s.key]}</strong>
                  <span>{s.label.toLowerCase()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
