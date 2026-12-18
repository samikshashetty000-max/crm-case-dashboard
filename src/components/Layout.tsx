import { NavLink, Outlet } from 'react-router'
import { CURRENT_AGENT, freshState } from '../lib/state'
import { useStore } from '../lib/store'

const REPO_URL = 'https://github.com/samikshashetty000-max/crm-case-dashboard'

export function Layout() {
  const { dispatch } = useStore()
  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            ◆
          </span>
          <span>Casebook</span>
        </div>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/cases">Case queue</NavLink>
          <NavLink to="/cases/new">New case</NavLink>
        </nav>
        <div className="sidebar-foot">
          <div className="me">
            <span className="avatar" aria-hidden="true">
              {CURRENT_AGENT.name
                .split(' ')
                .map((p) => p[0])
                .join('')}
            </span>
            <div>
              <div>{CURRENT_AGENT.name}</div>
              <div className="muted small">Support agent (demo)</div>
            </div>
          </div>
          <button
            type="button"
            className="link small"
            onClick={() => {
              if (window.confirm('Reset all demo data? Your edits will be lost.')) dispatch({ type: 'reset', state: freshState() })
            }}
          >
            Reset demo data
          </button>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="small">
            Source on GitHub
          </a>
        </div>
      </aside>
      <main id="main" className="content" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
