import { describe, expect, it } from 'vitest'
import { generateCases } from './data'
import { applyFilters, DEFAULT_FILTERS, filtersFromParams, filtersToParams } from './filters'
import { slaFor } from './sla'

const NOW = Date.UTC(2026, 11, 18, 12)
const cases = generateCases({ now: NOW })

describe('URL params', () => {
  it('round-trips filters', () => {
    const f = { ...DEFAULT_FILTERS, q: 'invoice', priority: 'High', owner: 'a2', sort: 'created' as const, dir: 'desc' as const }
    expect(filtersFromParams(filtersToParams(f))).toEqual(f)
  })

  it('keeps the default out of the URL', () => {
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('')
  })

  it('treats an SLA link as "any status"', () => {
    expect(filtersFromParams(new URLSearchParams('sla=met')).status).toBe('')
  })
})

describe('applyFilters', () => {
  it('shows open cases by default, most urgent first', () => {
    const rows = applyFilters(cases, DEFAULT_FILTERS, NOW)
    expect(rows.every((c) => c.status !== 'Resolved')).toBe(true)
    const due = rows.map((c) => slaFor(c, NOW).dueAt)
    expect(due).toEqual([...due].sort((a, b) => a - b))
  })

  it('combines filters', () => {
    const rows = applyFilters(cases, { ...DEFAULT_FILTERS, status: '', priority: 'High', owner: 'a1' }, NOW)
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((c) => c.priority === 'High' && c.ownerId === 'a1')).toBe(true)
  })

  it('searches id, subject, account and contact', () => {
    const target = cases[5]
    expect(applyFilters(cases, { ...DEFAULT_FILTERS, status: '', q: target.id }, NOW)).toEqual([target])
    const byAccount = applyFilters(cases, { ...DEFAULT_FILTERS, status: '', q: 'coho' }, NOW)
    expect(byAccount.every((c) => c.account === 'Coho Winery')).toBe(true)
  })

  it('filters unassigned cases', () => {
    const rows = applyFilters(cases, { ...DEFAULT_FILTERS, owner: 'none' }, NOW)
    expect(rows.every((c) => c.ownerId === null)).toBe(true)
  })
})
