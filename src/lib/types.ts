export const PRIORITIES = ['Critical', 'High', 'Normal', 'Low'] as const
export const STATUSES = ['New', 'In progress', 'Waiting on customer', 'Resolved'] as const
export const CHANNELS = ['Email', 'Phone', 'Web', 'Chat'] as const
export const CATEGORIES = ['Billing', 'Login & access', 'Bug', 'Feature request', 'Onboarding', 'Integrations'] as const

export type Priority = (typeof PRIORITIES)[number]
export type Status = (typeof STATUSES)[number]
export type Channel = (typeof CHANNELS)[number]
export type Category = (typeof CATEGORIES)[number]

export interface Agent {
  id: string
  name: string
}

export interface TimelineEvent {
  id: string
  at: number
  kind: 'created' | 'note' | 'status' | 'owner' | 'priority'
  author: string
  text: string
}

export interface Case {
  id: string
  subject: string
  description: string
  account: string
  contact: string
  contactEmail: string
  priority: Priority
  status: Status
  channel: Channel
  category: Category
  ownerId: string | null
  createdAt: number
  resolvedAt: number | null
  timeline: TimelineEvent[]
}

/** Hours allowed to resolve a case, by priority. */
export const SLA_HOURS: Record<Priority, number> = {
  Critical: 4,
  High: 8,
  Normal: 24,
  Low: 72,
}

export const HOUR = 60 * 60 * 1000
export const DAY = 24 * HOUR
