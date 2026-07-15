import type { AuditEntry, CaseRecord, TimelineEvent } from './types'

export const cases: CaseRecord[] = [
  {
    id: 'case-1042',
    reference: 'CT-1042',
    title: 'Northstar vendor review',
    summary: 'Potential conflict in the vendor selection process for the Northstar renewal.',
    owner: 'Maya Chen',
    status: 'In review',
    priority: 'High',
    updatedAt: '18 min ago',
    participants: ['Sam Ortega', 'Priya Rao', 'Northstar Ltd.'],
  },
  {
    id: 'case-1038',
    reference: 'CT-1038',
    title: 'Expense policy exception',
    summary: 'Repeated exception requests tied to the Q2 customer summit.',
    owner: 'Jon Bell',
    status: 'Needs evidence',
    priority: 'Medium',
    updatedAt: 'Yesterday',
    participants: ['Riley Hart', 'Finance Ops'],
  },
  {
    id: 'case-1029',
    reference: 'CT-1029',
    title: 'Data export request',
    summary: 'Review of an unusual customer-data export before offboarding.',
    owner: 'Maya Chen',
    status: 'Ready to close',
    priority: 'Low',
    updatedAt: 'Jul 11',
    participants: ['Lee Wilson', 'Security'],
  },
]

export const timeline: TimelineEvent[] = [
  {
    id: 'event-1', caseId: 'case-1042', title: 'Renewal shortlist shared',
    detail: 'Procurement circulated a shortlist naming Northstar and two alternatives.',
    occurredAt: '2026-06-04T09:12:00', source: 'Renewal shortlist.pdf', sourceType: 'Document',
    verification: 'Human verified', confidence: 1,
  },
  {
    id: 'event-2', caseId: 'case-1042', title: 'Prior relationship mentioned',
    detail: 'Sam wrote that he had worked with Northstar’s sales lead at a previous company.',
    occurredAt: '2026-06-07T14:36:00', source: 'Procurement — Northstar.eml', sourceType: 'Message',
    verification: 'AI extracted', confidence: 0.91,
  },
  {
    id: 'event-3', caseId: 'case-1042', title: 'Scoring criteria changed',
    detail: 'The weighting for implementation experience increased from 15% to 30%.',
    occurredAt: '2026-06-10T11:05:00', source: 'Vendor scoring v3.xlsx', sourceType: 'Document',
    verification: 'Human verified', confidence: 1,
  },
  {
    id: 'event-4', caseId: 'case-1042', title: 'Selection review meeting',
    detail: 'Reviewers discussed the revised score and requested a written conflict disclosure.',
    occurredAt: '2026-06-12T15:30:00', source: 'Meeting notes — Jun 12', sourceType: 'Meeting',
    verification: 'Unverified', confidence: 0.72,
  },
  {
    id: 'event-5', caseId: 'case-1042', title: 'Disclosure requested',
    detail: 'Compliance asked Sam to document the nature and dates of the prior relationship.',
    occurredAt: '2026-06-13T08:48:00', source: 'Compliance follow-up.eml', sourceType: 'Message',
    verification: 'Human verified', confidence: 1,
  },
  {
    id: 'event-6', caseId: 'case-1038', title: 'Third exception submitted',
    detail: 'A third policy exception was filed for ground transport.',
    occurredAt: '2026-06-20T10:20:00', source: 'Exception request #3.pdf', sourceType: 'Document',
    verification: 'AI extracted', confidence: 0.88,
  },
  {
    id: 'event-7', caseId: 'case-1029', title: 'Export log reviewed',
    detail: 'Security confirmed the export contained only assigned customer accounts.',
    occurredAt: '2026-07-09T16:10:00', source: 'Security review note', sourceType: 'Note',
    verification: 'Human verified', confidence: 1,
  },
]

export const auditEntries: AuditEntry[] = [
  {
    id: 'audit-1', caseId: 'case-1042', eventId: 'event-5', action: 'Evidence verified',
    actor: 'Maya Chen', occurredAt: '2026-06-13T09:14:00',
    detail: 'Verified “Disclosure requested” against Compliance follow-up.eml.',
  },
  {
    id: 'audit-2', caseId: 'case-1042', eventId: 'event-4', action: 'Evidence added',
    actor: 'Maya Chen', occurredAt: '2026-06-12T16:02:00',
    detail: 'Added “Selection review meeting” from Meeting notes — Jun 12.',
  },
  {
    id: 'audit-3', caseId: 'case-1038', eventId: 'event-6', action: 'Evidence added',
    actor: 'Jon Bell', occurredAt: '2026-06-20T11:03:00',
    detail: 'Added “Third exception submitted” from Exception request #3.pdf.',
  },
]
