import { describe, expect, it } from 'vitest'
import { generateCases } from './data'
import { computeKpis, dailyVolume, openByPriority, openByStatus } from './metrics'
import { slaFor } from './sla'

const NOW = Date.UTC(2026, 11, 18, 12)

describe('generateCases', () => {
  const cases = generateCases({ now: NOW })

  it('is deterministic for a seed', () => {
    expect(generateCases({ now: NOW })).toEqual(cases)
    expect(generateCases({ now: NOW, seed: 7 })[0].id).not.toBe(undefined)
  })

  it('produces unique ids, newest first, all in the past', () => {
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length)
    for (let i = 1; i < cases.length; i++) expect(cases[i - 1].createdAt).toBeGreaterThanOrEqual(cases[i].createdAt)
    expect(cases.every((c) => c.createdAt <= NOW && (c.resolvedAt ?? 0) <= NOW)).toBe(true)
  })

  it('keeps status and resolvedAt consistent', () => {
    for (const c of cases) expect(c.status === 'Resolved').toBe(c.resolvedAt !== null)
  })

  it('only uses example.com addresses', () => {
    expect(cases.every((c) => c.contactEmail.endsWith('@example.com'))).toBe(true)
  })
})

describe('metrics', () => {
  const cases = generateCases({ now: NOW })
  const kpis = computeKpis(cases, NOW)

  it('counts open cases consistently across views', () => {
    const open = cases.filter((c) => c.status !== 'Resolved').length
    expect(kpis.open).toBe(open)
    expect(openByStatus(cases).reduce((s, b) => s + b.value, 0)).toBe(open)
    expect(openByPriority(cases).reduce((s, b) => s + b.value, 0)).toBe(open)
  })

  it('counts breached cases', () => {
    expect(kpis.breached).toBe(cases.filter((c) => slaFor(c, NOW).state === 'breached').length)
  })

  it('returns one point per day with sensible totals', () => {
    const days = dailyVolume(cases, NOW, 30)
    expect(days).toHaveLength(30)
    expect(days.at(-1)!.day).toBeLessThanOrEqual(NOW)
    const created = days.reduce((s, d) => s + d.created, 0)
    expect(created).toBeGreaterThan(0)
    expect(created).toBeLessThanOrEqual(cases.length)
  })

  it('computes rates in range', () => {
    expect(kpis.slaMetRate).toBeGreaterThan(0)
    expect(kpis.slaMetRate).toBeLessThanOrEqual(1)
    expect(kpis.medianResolutionHours).toBeGreaterThan(0)
  })
})
