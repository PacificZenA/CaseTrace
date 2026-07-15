import { createEvidenceRecords, createVerificationAudit, validateEvidence } from '../src/domain'
import type { AuditEntry, CaseRecord, NewEvidence, TimelineEvent } from '../src/types'

export class CaseStoreError extends Error {
  constructor(
    message: string,
    public readonly code: 'CASE_NOT_FOUND' | 'EVENT_NOT_FOUND' | 'INVALID_EVIDENCE' | 'IDEMPOTENCY_CONFLICT',
    public readonly status: number,
  ) {
    super(message)
  }
}

export interface AddEvidenceCommand {
  caseId: string
  evidence: NewEvidence
  actor: string
  idempotencyKey: string
}

export interface StoreDependencies {
  makeId: (prefix: 'event' | 'audit') => string
  now: () => string
}

export class InMemoryCaseStore {
  private events: TimelineEvent[]
  private auditEntries: AuditEntry[]
  private readonly idempotencyResults = new Map<string, { fingerprint: string; eventId: string }>()

  constructor(
    private readonly cases: CaseRecord[],
    events: TimelineEvent[],
    auditEntries: AuditEntry[],
    private readonly dependencies: StoreDependencies,
  ) {
    this.events = structuredClone(events)
    this.auditEntries = structuredClone(auditEntries)
  }

  listCases() {
    return structuredClone(this.cases)
  }

  getTimeline(caseId: string) {
    this.requireCase(caseId)
    return structuredClone(
      this.events
        .filter((event) => event.caseId === caseId)
        .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt)),
    )
  }

  getAuditEntries(caseId: string) {
    this.requireCase(caseId)
    return structuredClone(this.auditEntries.filter((entry) => entry.caseId === caseId))
  }

  addEvidence(command: AddEvidenceCommand) {
    this.requireCase(command.caseId)
    const errors = validateEvidence(command.evidence, new Date(this.dependencies.now()))
    if (Object.keys(errors).length > 0) {
      throw new CaseStoreError(JSON.stringify(errors), 'INVALID_EVIDENCE', 422)
    }

    const key = `${command.caseId}:${command.idempotencyKey}`
    const fingerprint = JSON.stringify(command.evidence)
    const previous = this.idempotencyResults.get(key)
    if (previous) {
      if (previous.fingerprint !== fingerprint) {
        throw new CaseStoreError('The idempotency key was already used for different evidence.', 'IDEMPOTENCY_CONFLICT', 409)
      }
      return structuredClone(this.events.find((event) => event.id === previous.eventId)!)
    }

    const now = this.dependencies.now()
    const records = createEvidenceRecords(command.evidence, command.caseId, {
      id: this.dependencies.makeId('event'),
      auditId: this.dependencies.makeId('audit'),
      actor: command.actor,
      now,
    })
    this.events.push(records.event)
    this.auditEntries.unshift(records.auditEntry)
    this.idempotencyResults.set(key, { fingerprint, eventId: records.event.id })
    return structuredClone(records.event)
  }

  verifyEvidence(eventId: string, actor: string) {
    const index = this.events.findIndex((event) => event.id === eventId)
    if (index < 0) throw new CaseStoreError('Evidence event not found.', 'EVENT_NOT_FOUND', 404)
    const event = this.events[index]
    if (event.verification === 'Human verified') return structuredClone(event)

    const now = this.dependencies.now()
    this.events[index] = { ...event, verification: 'Human verified', confidence: 1 }
    this.auditEntries.unshift(createVerificationAudit(event, {
      id: this.dependencies.makeId('audit'), actor, now,
    }))
    return structuredClone(this.events[index])
  }

  private requireCase(caseId: string) {
    if (!this.cases.some((item) => item.id === caseId)) {
      throw new CaseStoreError('Case not found.', 'CASE_NOT_FOUND', 404)
    }
  }
}
