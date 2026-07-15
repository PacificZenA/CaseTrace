import { beforeEach, describe, expect, it } from 'vitest'
import { auditEntries, cases, timeline } from '../src/data'
import { CaseStoreError, InMemoryCaseStore } from './caseStore'
import type { NewEvidence } from '../src/types'

const evidence: NewEvidence = {
  title: 'Signed disclosure received',
  detail: 'Compliance received the signed disclosure.',
  occurredAt: '2026-07-15T13:00:00.000Z',
  source: 'signed-disclosure.pdf',
  sourceType: 'Document',
}

describe('InMemoryCaseStore', () => {
  let sequence = 0
  let store: InMemoryCaseStore

  beforeEach(() => {
    sequence = 0
    store = new InMemoryCaseStore(cases, timeline, auditEntries, {
      makeId: (prefix) => `${prefix}-generated-${++sequence}`,
      now: () => '2026-07-15T14:00:00.000Z',
    })
  })

  it('adds evidence and its audit entry together', () => {
    const created = store.addEvidence({ caseId: 'case-1042', evidence, actor: 'Maya Chen', idempotencyKey: 'request-1' })
    expect(store.getTimeline('case-1042')).toContainEqual(created)
    expect(store.getAuditEntries('case-1042')[0]).toMatchObject({ eventId: created.id, action: 'Evidence added' })
  })

  it('returns the original result when the same request is retried', () => {
    const command = { caseId: 'case-1042', evidence, actor: 'Maya Chen', idempotencyKey: 'request-1' }
    const first = store.addEvidence(command)
    const retry = store.addEvidence(command)
    expect(retry).toEqual(first)
    expect(store.getTimeline('case-1042').filter((event) => event.id === first.id)).toHaveLength(1)
  })

  it('rejects reuse of an idempotency key with different content', () => {
    store.addEvidence({ caseId: 'case-1042', evidence, actor: 'Maya Chen', idempotencyKey: 'request-1' })
    expect(() => store.addEvidence({
      caseId: 'case-1042', evidence: { ...evidence, title: 'Different event' }, actor: 'Maya Chen', idempotencyKey: 'request-1',
    })).toThrowError(expect.objectContaining<Partial<CaseStoreError>>({ code: 'IDEMPOTENCY_CONFLICT', status: 409 }))
  })

  it('makes verification idempotent and writes one audit record', () => {
    const before = store.getAuditEntries('case-1042').length
    store.verifyEvidence('event-4', 'Maya Chen')
    store.verifyEvidence('event-4', 'Maya Chen')
    expect(store.getAuditEntries('case-1042')).toHaveLength(before + 1)
    expect(store.getTimeline('case-1042').find((event) => event.id === 'event-4')?.verification).toBe('Human verified')
  })
})
