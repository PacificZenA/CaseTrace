export type CaseStatus = 'In review' | 'Needs evidence' | 'Ready to close'
export type CasePriority = 'High' | 'Medium' | 'Low'
export type EventKind = 'Message' | 'Document' | 'Meeting' | 'Note'
export type Verification = 'Human verified' | 'AI extracted' | 'Unverified'

export interface CaseRecord {
  id: string
  reference: string
  title: string
  summary: string
  owner: string
  status: CaseStatus
  priority: CasePriority
  updatedAt: string
  participants: string[]
}

export interface TimelineEvent {
  id: string
  caseId: string
  title: string
  detail: string
  occurredAt: string
  source: string
  sourceType: EventKind
  verification: Verification
  confidence: number
  ingestedAt?: string
  addedBy?: string
}

export interface NewEvidence {
  title: string
  detail: string
  occurredAt: string
  source: string
  sourceType: EventKind
}

export type AuditAction = 'Evidence added' | 'Evidence verified' | 'Workspace reset'

export interface AuditEntry {
  id: string
  caseId: string
  eventId?: string
  action: AuditAction
  actor: string
  occurredAt: string
  detail: string
}

export interface WorkspaceState {
  version: 1
  events: TimelineEvent[]
  auditEntries: AuditEntry[]
}
