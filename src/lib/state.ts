import { agentName, generateCases } from './data'
import { type Case, type Category, type Channel, type Priority, type Status } from './types'

export const STORAGE_KEY = 'crm-case-dashboard:v1'
const MAX_AGE = 7 * 24 * 60 * 60 * 1000
/** The signed-in agent in this demo. */
export const CURRENT_AGENT = { id: 'a1', name: 'Maya Fernandes' }

export interface State {
  cases: Case[]
  generatedAt: number
}

export interface NewCase {
  subject: string
  description: string
  account: string
  contact: string
  contactEmail: string
  priority: Priority
  channel: Channel
  category: Category
  ownerId: string | null
}

export type Action =
  | { type: 'status'; id: string; status: Status; at: number }
  | { type: 'owner'; id: string; ownerId: string | null; at: number }
  | { type: 'priority'; id: string; priority: Priority; at: number }
  | { type: 'note'; id: string; text: string; at: number }
  | { type: 'create'; id: string; input: NewCase; at: number }
  | { type: 'reset'; state: State }

let noteSeq = 0
const newEventId = (at: number) => `u${at.toString(36)}${(++noteSeq).toString(36)}`

function update(state: State, id: string, fn: (c: Case) => Case): State {
  return { ...state, cases: state.cases.map((c) => (c.id === id ? fn(c) : c)) }
}

export function reducer(state: State, action: Action): State {
  const author = CURRENT_AGENT.name
  switch (action.type) {
    case 'status':
      return update(state, action.id, (c) =>
        c.status === action.status
          ? c
          : {
              ...c,
              status: action.status,
              resolvedAt: action.status === 'Resolved' ? action.at : null,
              timeline: [
                ...c.timeline,
                { id: newEventId(action.at), at: action.at, kind: 'status', author, text: `Status changed from ${c.status} to ${action.status}.` },
              ],
            },
      )
    case 'owner':
      return update(state, action.id, (c) =>
        c.ownerId === action.ownerId
          ? c
          : {
              ...c,
              ownerId: action.ownerId,
              timeline: [
                ...c.timeline,
                {
                  id: newEventId(action.at),
                  at: action.at,
                  kind: 'owner',
                  author,
                  text: action.ownerId ? `Assigned to ${agentName(action.ownerId)}.` : 'Unassigned.',
                },
              ],
            },
      )
    case 'priority':
      return update(state, action.id, (c) =>
        c.priority === action.priority
          ? c
          : {
              ...c,
              priority: action.priority,
              timeline: [
                ...c.timeline,
                { id: newEventId(action.at), at: action.at, kind: 'priority', author, text: `Priority changed from ${c.priority} to ${action.priority}.` },
              ],
            },
      )
    case 'note': {
      const text = action.text.trim()
      if (!text) return state
      return update(state, action.id, (c) => ({
        ...c,
        timeline: [...c.timeline, { id: newEventId(action.at), at: action.at, kind: 'note', author, text }],
      }))
    }
    case 'create': {
      const created: Case = {
        ...action.input,
        id: action.id,
        status: 'New',
        createdAt: action.at,
        resolvedAt: null,
        timeline: [{ id: newEventId(action.at), at: action.at, kind: 'created', author, text: `Case logged by ${author}.` }],
      }
      return { ...state, cases: [created, ...state.cases] }
    }
    case 'reset':
      return action.state
  }
}

export function nextCaseId(cases: Case[]): string {
  const max = cases.reduce((m, c) => Math.max(m, Number(c.id.replace(/\D/g, '')) || 0), 0)
  return `CAS-${String(max + 1).padStart(5, '0')}`
}

export const freshState = (now = Date.now()): State => ({ cases: generateCases({ now }), generatedAt: now })

export function loadState(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as State
      if (Array.isArray(parsed.cases) && Date.now() - parsed.generatedAt < MAX_AGE) return parsed
    }
  } catch {
    // Corrupt or unavailable storage: fall back to fresh demo data.
  }
  return freshState()
}
