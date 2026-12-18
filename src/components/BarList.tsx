import { Link } from 'react-router'

export interface Bar {
  label: string
  value: number
  to?: string
}

/** Horizontal bars with direct value labels; each bar is a link into the filtered queue. */
export function BarList({ bars, label }: { bars: Bar[]; label: string }) {
  const max = Math.max(1, ...bars.map((b) => b.value))
  return (
    <ul className="barlist" aria-label={label}>
      {bars.map((b) => {
        const content = (
          <>
            <span className="bar-label">{b.label}</span>
            <span className="bar-track">
              <span className="bar-fill" style={{ width: `${(b.value / max) * 100}%` }} />
            </span>
            <span className="bar-value">{b.value}</span>
          </>
        )
        return (
          <li key={b.label}>
            {b.to ? (
              <Link to={b.to} className="bar-row" title={`${b.label}: ${b.value} open cases`}>
                {content}
              </Link>
            ) : (
              <div className="bar-row">{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
