import type { AuditEntry, TimelineEvent, WorkspaceState } from './types'

export const WORKSPACE_STORAGE_KEY = 'casetrace.workspace.v1'

export function createInitialWorkspace(events: TimelineEvent[], auditEntries: AuditEntry[]): WorkspaceState {
  return { version: 1, events, auditEntries }
}

export function loadWorkspace(
  storage: Pick<Storage, 'getItem'>,
  fallback: WorkspaceState,
): WorkspaceState {
  try {
    const raw = storage.getItem(WORKSPACE_STORAGE_KEY)
    if (!raw) return fallback
    const value: unknown = JSON.parse(raw)
    if (!isWorkspaceState(value)) return fallback
    return value
  } catch {
    return fallback
  }
}

export function saveWorkspace(storage: Pick<Storage, 'setItem'>, state: WorkspaceState) {
  try {
    storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function clearWorkspace(storage: Pick<Storage, 'removeItem'>) {
  try {
    storage.removeItem(WORKSPACE_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

function isWorkspaceState(value: unknown): value is WorkspaceState {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<WorkspaceState>
  return candidate.version === 1
    && Array.isArray(candidate.events)
    && candidate.events.every(isTimelineEvent)
    && Array.isArray(candidate.auditEntries)
    && candidate.auditEntries.every(isAuditEntry)
}

function isAuditEntry(value: unknown) {
  if (!value || typeof value !== 'object') return false
  const entry = value as Record<string, unknown>
  return typeof entry.id === 'string'
    && typeof entry.caseId === 'string'
    && typeof entry.action === 'string'
    && typeof entry.actor === 'string'
    && typeof entry.occurredAt === 'string'
}

function isTimelineEvent(value: unknown): value is TimelineEvent {
  if (!value || typeof value !== 'object') return false
  const event = value as Partial<TimelineEvent>
  return typeof event.id === 'string'
    && typeof event.caseId === 'string'
    && typeof event.title === 'string'
    && typeof event.occurredAt === 'string'
    && typeof event.source === 'string'
}
