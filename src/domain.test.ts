import { describe, expect, it } from 'vitest'
import { timeline } from './data'
import { createEvidenceRecords, createVerificationAudit, filterTimeline, validateEvidence } from './domain'
import type { NewEvidence } from './types'

describe('filterTimeline', () => {
  it('keeps results within the selected case and sorts chronologically', () => {
    const result = filterTimeline([...timeline].reverse(), 'case-1042', '', 'All')
    expect(result).toHaveLength(5)
    expect(result[0].id).toBe('event-1')
    expect(result.at(-1)?.id).toBe('event-5')
  })

  it('composes source type and text search', () => {
    const result = filterTimeline(timeline, 'case-1042', 'northstar', 'Message')
    expect(result.map((event) => event.id)).toEqual(['event-2'])
  })
})

describe('evidence invariants', () => {
  const validEvidence: NewEvidence = {
    title: 'Disclosure received',
    detail: 'A signed disclosure was received.',
    occurredAt: '2026-07-15T14:00:00.000Z',
    source: 'disclosure.pdf',
    sourceType: 'Document',
  }

  it('rejects missing provenance and future event times', () => {
    const errors = validateEvidence(
      { ...validEvidence, source: ' ', occurredAt: '2026-07-16T14:00:00.000Z' },
      new Date('2026-07-15T14:00:00.000Z'),
    )
    expect(errors.source).toBe('Add a source reference.')
    expect(errors.occurredAt).toBe('An evidence event cannot be in the future.')
  })

  it('creates an unverified event and its audit record atomically', () => {
    const records = createEvidenceRecords(validEvidence, 'case-1042', {
      id: 'event-new', auditId: 'audit-new', actor: 'Maya Chen', now: '2026-07-15T14:05:00.000Z',
    })
    expect(records.event.verification).toBe('Unverified')
    expect(records.event.source).toBe('disclosure.pdf')
    expect(records.auditEntry.eventId).toBe(records.event.id)
    expect(records.auditEntry.action).toBe('Evidence added')
  })

  it('links verification activity to the evidence and case', () => {
    const event = timeline.find((item) => item.id === 'event-2')!
    const entry = createVerificationAudit(event, {
      id: 'audit-verify', actor: 'Maya Chen', now: '2026-07-15T14:05:00.000Z',
    })
    expect(entry.caseId).toBe(event.caseId)
    expect(entry.eventId).toBe(event.id)
    expect(entry.action).toBe('Evidence verified')
  })
})
