import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { AGENTS } from '../lib/data'
import { nextCaseId, type NewCase as NewCaseInput } from '../lib/state'
import { useStore } from '../lib/store'
import { CATEGORIES, CHANNELS, PRIORITIES, SLA_HOURS } from '../lib/types'
import { validate } from '../lib/validation'

const EMPTY: NewCaseInput = {
  subject: '',
  description: '',
  account: '',
  contact: '',
  contactEmail: '',
  priority: 'Normal',
  channel: 'Phone',
  category: 'Bug',
  ownerId: null,
}

export function NewCase() {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const [input, setInput] = useState<NewCaseInput>(EMPTY)
  const [submitted, setSubmitted] = useState(false)
  const errors = validate(input)
  const show = (k: keyof NewCaseInput) => (submitted ? errors[k] : undefined)

  const field = <K extends keyof NewCaseInput>(key: K) => ({
    value: (input[key] ?? '') as string,
    onChange: (e: { target: { value: string } }) => setInput((v) => ({ ...v, [key]: e.target.value })),
    'aria-invalid': show(key) ? true : undefined,
    'aria-describedby': show(key) ? `${key}-error` : undefined,
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length) {
      const first = Object.keys(errors)[0]
      document.getElementById(`f-${first}`)?.focus()
      return
    }
    const id = nextCaseId(state.cases)
    dispatch({
      type: 'create',
      id,
      at: Date.now(),
      input: { ...input, subject: input.subject.trim(), contactEmail: input.contactEmail.trim().toLowerCase() },
    })
    navigate(`/cases/${id}`)
  }

  return (
    <div className="page narrow">
      <header className="page-head">
        <div>
          <h1>New case</h1>
          <p className="muted">Log a case on behalf of a customer. Fields marked * are required.</p>
        </div>
      </header>
      <form className="card form" onSubmit={onSubmit} noValidate>
        <label className="full">
          <span>Subject *</span>
          <input id="f-subject" {...field('subject')} />
          <FieldError id="subject-error" message={show('subject')} />
        </label>
        <label>
          <span>Account *</span>
          <input id="f-account" list="accounts" {...field('account')} />
          <datalist id="accounts">
            {[...new Set(state.cases.map((c) => c.account))].sort().map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
          <FieldError id="account-error" message={show('account')} />
        </label>
        <label>
          <span>Contact name *</span>
          <input id="f-contact" {...field('contact')} />
          <FieldError id="contact-error" message={show('contact')} />
        </label>
        <label>
          <span>Contact email</span>
          <input id="f-contactEmail" type="email" {...field('contactEmail')} />
          <FieldError id="contactEmail-error" message={show('contactEmail')} />
        </label>
        <label>
          <span>Priority</span>
          <select {...field('priority')}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} ({SLA_HOURS[p]}h SLA)
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Channel</span>
          <select {...field('channel')}>
            {CHANNELS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Category</span>
          <select {...field('category')}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Owner</span>
          <select
            value={input.ownerId ?? ''}
            onChange={(e) => setInput((v) => ({ ...v, ownerId: e.target.value || null }))}
          >
            <option value="">Unassigned</option>
            {AGENTS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className="full">
          <span>Description</span>
          <textarea rows={4} {...field('description')} />
        </label>
        <div className="full form-actions">
          <button type="button" className="button" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            Create case
          </button>
        </div>
      </form>
    </div>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <span id={id} className="field-error">
      {message}
    </span>
  ) : null
}
