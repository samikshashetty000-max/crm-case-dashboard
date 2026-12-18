import { describe, expect, it } from 'vitest'
import { generateCases } from './data'
import { nextCaseId, reducer, type State } from './state'
import { validate } from './validation'

const NOW = Date.UTC(2026, 11, 18, 12)
const initial = (): State => ({ cases: generateCases({ now: NOW, count: 20 }), generatedAt: NOW })

describe('reducer', () => {
  it('resolves a case and logs it on the timeline', () => {
    const s0 = initial()
    const open = s0.cases.find((c) => c.status !== 'Resolved')!
    const s1 = reducer(s0, { type: 'status', id: open.id, status: 'Resolved', at: NOW })
    const updated = s1.cases.find((c) => c.id === open.id)!
    expect(updated.status).toBe('Resolved')
    expect(updated.resolvedAt).toBe(NOW)
    expect(updated.timeline.at(-1)!.text).toBe(`Status changed from ${open.status} to Resolved.`)
    expect(s0.cases.find((c) => c.id === open.id)).toBe(open) // original not mutated
  })

  it('clears resolvedAt when a case is reopened', () => {
    const s0 = initial()
    const done = s0.cases.find((c) => c.status === 'Resolved')!
    const s1 = reducer(s0, { type: 'status', id: done.id, status: 'In progress', at: NOW })
    expect(s1.cases.find((c) => c.id === done.id)!.resolvedAt).toBeNull()
  })

  it('ignores no-op changes and blank notes', () => {
    const s0 = initial()
    const c = s0.cases[0]
    expect(reducer(s0, { type: 'status', id: c.id, status: c.status, at: NOW })).toEqual(s0)
    expect(reducer(s0, { type: 'note', id: c.id, text: '   ', at: NOW })).toBe(s0)
  })

  it('reassigns and records the new owner', () => {
    const s0 = initial()
    const c = s0.cases[0]
    const s1 = reducer(s0, { type: 'owner', id: c.id, ownerId: null, at: NOW })
    expect(s1.cases[0].ownerId).toBeNull()
    expect(s1.cases[0].timeline.at(-1)!.text).toMatch(/Unassigned|Assigned/)
  })

  it('creates a new case at the top with the next id', () => {
    const s0 = initial()
    const id = nextCaseId(s0.cases)
    const s1 = reducer(s0, {
      type: 'create',
      id,
      at: NOW,
      input: {
        subject: 'Portal login loop',
        description: '',
        account: 'Contoso Ltd',
        contact: 'Ana Silva',
        contactEmail: 'ana.silva@example.com',
        priority: 'High',
        channel: 'Phone',
        category: 'Login & access',
        ownerId: null,
      },
    })
    expect(s1.cases[0]).toMatchObject({ id, status: 'New', resolvedAt: null, createdAt: NOW })
    expect(s1.cases).toHaveLength(21)
  })
})

describe('validate', () => {
  const ok = {
    subject: 'Portal login loop',
    description: '',
    account: 'Contoso Ltd',
    contact: 'Ana Silva',
    contactEmail: '',
    priority: 'High' as const,
    channel: 'Phone' as const,
    category: 'Bug' as const,
    ownerId: null,
  }
  it('accepts a complete case', () => expect(validate(ok)).toEqual({}))
  it('flags short subjects, missing fields and bad emails', () => {
    expect(Object.keys(validate({ ...ok, subject: 'hi', account: ' ', contactEmail: 'nope' }))).toEqual([
      'subject',
      'account',
      'contactEmail',
    ])
  })
})
