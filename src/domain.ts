import type { AuditEntry, EventKind, NewEvidence, TimelineEvent } from './types'

export function filterTimeline(
  events: TimelineEvent[],
  caseId: string,
  query: string,
  kind: EventKind | 'All',
) {
  const normalized = query.trim().toLocaleLowerCase()

  return events
    .filter((event) => event.caseId === caseId)
    .filter((event) => kind === 'All' || event.sourceType === kind)
    .filter((event) => {
      if (!normalized) return true
      return [event.title, event.detail, event.source]
        .some((value) => value.toLocaleLowerCase().includes(normalized))
    })
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
}

export function formatEventDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(value))
}

export type EvidenceValidationErrors = Partial<Record<keyof NewEvidence, string>>

export function validateEvidence(value: NewEvidence, now = new Date()): EvidenceValidationErrors {
  const errors: EvidenceValidationErrors = {}
  const occurredAt = new Date(value.occurredAt)

  if (value.title.trim().length < 3) errors.title = 'Use at least 3 characters.'
  if (value.title.trim().length > 120) errors.title = 'Keep the title under 120 characters.'
  if (value.detail.trim().length > 1000) errors.detail = 'Keep the description under 1,000 characters.'
  if (!value.source.trim()) errors.source = 'Add a source reference.'
  if (Number.isNaN(occurredAt.getTime())) errors.occurredAt = 'Choose a valid event date.'
  if (!Number.isNaN(occurredAt.getTime()) && occurredAt.getTime() > now.getTime() + 5 * 60_000) {
    errors.occurredAt = 'An evidence event cannot be in the future.'
  }

  return errors
}

export function createEvidenceRecords(
  evidence: NewEvidence,
  caseId: string,
  options: { id: string; auditId: string; actor: string; now: string },
): { event: TimelineEvent; auditEntry: AuditEntry } {
  const event: TimelineEvent = {
    ...evidence,
    title: evidence.title.trim(),
    detail: evidence.detail.trim(),
    source: evidence.source.trim(),
    id: options.id,
    caseId,
    verification: 'Unverified',
    confidence: 1,
    ingestedAt: options.now,
    addedBy: options.actor,
  }

  return {
    event,
    auditEntry: {
      id: options.auditId,
      caseId,
      eventId: event.id,
      action: 'Evidence added',
      actor: options.actor,
      occurredAt: options.now,
      detail: `Added “${event.title}” from ${event.source}.`,
    },
  }
}

export function createVerificationAudit(
  event: TimelineEvent,
  options: { id: string; actor: string; now: string },
): AuditEntry {
  return {
    id: options.id,
    caseId: event.caseId,
    eventId: event.id,
    action: 'Evidence verified',
    actor: options.actor,
    occurredAt: options.now,
    detail: `Verified “${event.title}” against ${event.source}.`,
  }
}
