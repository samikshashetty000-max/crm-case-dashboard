/**
 * Synthetic demo data. Companies are Microsoft's fictional sample names, people
 * are invented, and every email address is on example.com.
 */
import { createRandom } from './random'
import { slaFor } from './sla'
import {
  CATEGORIES,
  CHANNELS,
  DAY,
  HOUR,
  SLA_HOURS,
  type Agent,
  type Case,
  type Category,
  type Status,
  type TimelineEvent,
} from './types'

export const AGENTS: Agent[] = [
  { id: 'a1', name: 'Maya Fernandes' },
  { id: 'a2', name: 'Daniel Okafor' },
  { id: 'a3', name: 'Priya Raman' },
  { id: 'a4', name: 'Lucas Meyer' },
  { id: 'a5', name: 'Hana Sato' },
  { id: 'a6', name: 'Omar Haddad' },
]

const ACCOUNTS = [
  'Contoso Ltd',
  'Fabrikam Inc',
  'Northwind Traders',
  'Adventure Works',
  'Litware Inc',
  'Proseware',
  'Tailspin Toys',
  'Wide World Importers',
  'Alpine Ski House',
  'Coho Winery',
]

const FIRST = ['Aisha', 'Ben', 'Chloe', 'Dev', 'Elena', 'Femi', 'Grace', 'Hiro', 'Isla', 'Jonas', 'Kavya', 'Leo', 'Mina', 'Nikhil', 'Olivia', 'Pablo', 'Rosa', 'Sam', 'Tara', 'Yusuf']
const LAST = ['Adams', 'Bose', 'Clarke', 'Dubois', 'Evans', 'Garcia', 'Iyer', 'Kim', 'Lopez', 'Murphy', 'Nair', 'Okoro', 'Patel', 'Silva', 'Tanaka', 'Weber']

const SUBJECTS: Record<Category, string[]> = {
  Billing: ['Invoice shows the wrong VAT rate', 'Charged twice for the annual plan', 'Need a copy of last month’s invoice', 'Credit note not applied'],
  'Login & access': ['Users locked out after SSO change', 'MFA codes not arriving', 'New starter can’t see the portal', 'Password reset link expired'],
  Bug: ['Export to Excel times out', 'Dashboard totals don’t match report', 'Mobile app crashes on case upload', 'Search returns archived records'],
  'Feature request': ['Bulk-assign cases from the queue', 'Add custom fields to the web form', 'Dark mode for the agent console', 'Schedule reports by email'],
  Onboarding: ['Help importing contacts from CSV', 'Training session for new team', 'Configure business hours and holidays', 'Set up email-to-case routing'],
  Integrations: ['Teams notifications stopped', 'Webhook retries failing with 401', 'Calendar sync duplicates events', 'ERP order sync is delayed'],
}

const NOTES = [
  'Reproduced on a test tenant. Collecting logs.',
  'Asked the customer for a screenshot and the exact time it happened.',
  'Escalated to product engineering with repro steps.',
  'Workaround shared; customer confirmed it unblocks them for now.',
  'Fix deployed. Waiting for the customer to confirm.',
  'Called the customer and walked through the settings together.',
]

export interface GenerateOptions {
  count?: number
  seed?: number
  now?: number
}

let eventSeq = 0
const event = (e: Omit<TimelineEvent, 'id'>): TimelineEvent => ({ id: `e${++eventSeq}`, ...e })

/** Generate a deterministic set of cases spread over the 45 days before `now`. */
export function generateCases({ count = 560, seed = 42, now = Date.now() }: GenerateOptions = {}): Case[] {
  const rnd = createRandom(seed)
  eventSeq = 0
  const cases: Case[] = []

  for (let i = 0; i < count; i++) {
    // Skew creation towards recent days so the queue feels busy.
    const ageDays = 45 * Math.pow(rnd.next(), 1.1)
    const createdAt = Math.round(now - ageDays * DAY - rnd.int(0, 59) * 60000)
    const priority = rnd.weighted(['Critical', 'High', 'Normal', 'Low'] as const, [1, 3, 6, 3])
    const category = rnd.pick(CATEGORIES)
    const channel = rnd.weighted(CHANNELS, [5, 2, 3, 2])
    const owner = rnd.next() < 0.93 ? rnd.pick(AGENTS) : null
    const first = rnd.pick(FIRST)
    const last = rnd.pick(LAST)
    const account = rnd.pick(ACCOUNTS)

    // Older cases are much more likely to be resolved.
    const window = SLA_HOURS[priority] * HOUR
    const ageMs = now - createdAt
    const resolved = ageMs > window * 0.3 && rnd.next() < Math.min(0.985, ageMs / (window * 1.6))
    let resolvedAt: number | null = null
    let status: Status
    if (resolved) {
      // Most cases land inside SLA; some overrun.
      const factor = rnd.next() < 0.82 ? 0.15 + rnd.next() * 0.8 : 1.05 + rnd.next() * 1.5
      resolvedAt = Math.min(now - 5 * 60000, createdAt + window * factor)
      status = 'Resolved'
    } else {
      status = owner ? rnd.weighted(['New', 'In progress', 'Waiting on customer'] as const, [2, 5, 3]) : 'New'
    }

    const id = `CAS-${String(10421 + i).padStart(5, '0')}`
    const timeline: TimelineEvent[] = [
      event({ at: createdAt, kind: 'created', author: `${first} ${last}`, text: `Case opened via ${channel.toLowerCase()}.` }),
    ]
    if (owner) {
      timeline.push(event({ at: createdAt + rnd.int(5, 50) * 60000, kind: 'owner', author: 'Routing rule', text: `Assigned to ${owner.name}.` }))
    }
    if (status !== 'New' && owner) {
      const end = resolvedAt ?? now
      timeline.push(event({ at: createdAt + (end - createdAt) * 0.4, kind: 'note', author: owner.name, text: rnd.pick(NOTES) }))
      if (status === 'Waiting on customer') {
        timeline.push(event({ at: createdAt + (end - createdAt) * 0.6, kind: 'status', author: owner.name, text: 'Status changed from In progress to Waiting on customer.' }))
      }
    }
    if (resolvedAt) {
      timeline.push(event({ at: resolvedAt, kind: 'status', author: owner?.name ?? 'System', text: 'Status changed to Resolved.' }))
    }

    cases.push({
      id,
      subject: rnd.pick(SUBJECTS[category]),
      description: `${first} from ${account} reports: ${rnd.pick(SUBJECTS[category]).toLowerCase()}. Impact: ${rnd.pick(['one user', 'a team of 12', 'all EU users', 'finance month-end close', 'the customer portal'])}.`,
      account,
      contact: `${first} ${last}`,
      contactEmail: `${first}.${last}@example.com`.toLowerCase(),
      priority,
      status,
      channel,
      category,
      ownerId: owner?.id ?? null,
      createdAt,
      resolvedAt,
      timeline,
    })
  }

  return cases.sort((a, b) => b.createdAt - a.createdAt)
}

export const agentName = (id: string | null) => AGENTS.find((a) => a.id === id)?.name ?? 'Unassigned'

/** Handy for tests and the dashboard: open cases that have already blown their SLA. */
export const breachedCases = (cases: Case[], now: number) => cases.filter((c) => slaFor(c, now).state === 'breached')
