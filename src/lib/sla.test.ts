import { describe, expect, it } from 'vitest'
import { formatDuration, slaFor } from './sla'
import { HOUR, type Case } from './types'

const NOW = Date.UTC(2026, 11, 18, 12)
const base = (over: Partial<Case>): Case => ({
  id: 'CAS-1',
  subject: 's',
  description: '',
  account: 'Contoso Ltd',
  contact: 'A B',
  contactEmail: 'a@example.com',
  priority: 'Normal',
  status: 'In progress',
  channel: 'Email',
  category: 'Bug',
  ownerId: 'a1',
  createdAt: NOW,
  resolvedAt: null,
  timeline: [],
  ...over,
})

describe('slaFor', () => {
  it('is on track early in the window', () => {
    expect(slaFor(base({ createdAt: NOW - 2 * HOUR }), NOW).state).toBe('on-track')
  })

  it('is at risk in the last quarter of the window', () => {
    // Normal = 24h; 19h elapsed leaves 5h, inside the 6h risk zone.
    expect(slaFor(base({ createdAt: NOW - 19 * HOUR }), NOW).state).toBe('at-risk')
  })

  it('uses at least a 2 hour risk zone for short SLAs', () => {
    // Critical = 4h; a quarter would be 1h, but 2.5h elapsed (1.5h left) is already at risk.
    expect(slaFor(base({ priority: 'Critical', createdAt: NOW - 2.5 * HOUR }), NOW).state).toBe('at-risk')
  })

  it('is breached once past due', () => {
    const sla = slaFor(base({ priority: 'High', createdAt: NOW - 9 * HOUR }), NOW)
    expect(sla.state).toBe('breached')
    expect(sla.remaining).toBe(-1 * HOUR)
  })

  it('judges resolved cases by when they were resolved, not now', () => {
    const created = NOW - 100 * HOUR
    expect(slaFor(base({ createdAt: created, resolvedAt: created + 20 * HOUR, status: 'Resolved' }), NOW).state).toBe('met')
    expect(slaFor(base({ createdAt: created, resolvedAt: created + 30 * HOUR, status: 'Resolved' }), NOW).state).toBe('missed')
  })
})

describe('formatDuration', () => {
  it.each([
    [45 * 60000, '45m'],
    [3 * HOUR + 20 * 60000, '3h 20m'],
    [52 * HOUR, '2d 4h'],
    [-90 * 60000, '1h 30m'],
  ])('%d ms -> %s', (ms, text) => expect(formatDuration(ms)).toBe(text))
})
