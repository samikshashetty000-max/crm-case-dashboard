import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from './App'
import { generateCases } from './lib/data'
import { StoreProvider } from './lib/store'

function renderAt(path: string) {
  const state = { cases: generateCases({ now: Date.now() }), generatedAt: Date.now() }
  render(
    <StoreProvider initialState={state}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </StoreProvider>,
  )
  return state
}

describe('Casebook', () => {
  it('shows KPIs and charts on the dashboard', () => {
    const state = renderAt('/')
    const open = state.cases.filter((c) => c.status !== 'Resolved').length
    const tile = screen.getByText('Open cases').closest('a')!
    expect(within(tile).getByText(String(open))).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /cases created and resolved per day/i })).toBeInTheDocument()
  })

  it('can show the chart as a table', async () => {
    const user = userEvent.setup()
    renderAt('/')
    await user.click(screen.getByRole('button', { name: /show as table/i }))
    expect(screen.getByRole('table', { name: /created and resolved per day/i })).toBeInTheDocument()
  })

  it('filters the queue by priority', async () => {
    const user = userEvent.setup()
    renderAt('/cases')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Priority' }), 'Low')
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) expect(within(row).getByText('Low')).toBeInTheDocument()
  })

  it('opens a case, changes its status and adds a note', async () => {
    const user = userEvent.setup()
    const state = renderAt('/cases')
    const first = state.cases.filter((c) => c.status !== 'Resolved')[0]
    await user.type(screen.getByRole('searchbox', { name: /search cases/i }), first.id)
    await user.click(screen.getByRole('link', { name: first.id }))

    expect(screen.getByRole('heading', { level: 1, name: first.subject })).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Resolved')
    expect(screen.getByText(`Status changed from ${first.status} to Resolved.`)).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: /add a note/i }), 'Called the customer back.')
    await user.click(screen.getByRole('button', { name: /add note/i }))
    expect(screen.getByText('Called the customer back.')).toBeInTheDocument()
  })

  it('validates and creates a new case', async () => {
    const user = userEvent.setup()
    renderAt('/cases/new')
    await user.click(screen.getByRole('button', { name: /create case/i }))
    expect(screen.getByText(/subject of at least 5 characters/i)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /subject/i })).toHaveFocus()

    await user.type(screen.getByRole('textbox', { name: /subject/i }), 'Portal login loop after SSO change')
    await user.type(screen.getByRole('combobox', { name: /account/i }), 'Contoso Ltd')
    await user.type(screen.getByRole('textbox', { name: /contact name/i }), 'Ana Silva')
    await user.click(screen.getByRole('button', { name: /create case/i }))

    expect(screen.getByRole('heading', { level: 1, name: 'Portal login loop after SSO change' })).toBeInTheDocument()
    expect(screen.getByText('New', { selector: '.badge' })).toBeInTheDocument()
  })
})
