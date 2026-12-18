import type { NewCase } from './state'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validate(input: NewCase): Partial<Record<keyof NewCase, string>> {
  const errors: Partial<Record<keyof NewCase, string>> = {}
  if (input.subject.trim().length < 5) errors.subject = 'Give the case a subject of at least 5 characters.'
  if (!input.account.trim()) errors.account = 'Which account is this for?'
  if (!input.contact.trim()) errors.contact = 'Add the contact’s name.'
  if (input.contactEmail.trim() && !EMAIL_RE.test(input.contactEmail.trim())) errors.contactEmail = 'That email address doesn’t look right.'
  return errors
}
