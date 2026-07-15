import { useRef, useState } from 'react'
import { auditEntries as initialAuditEntries, timeline as initialTimeline } from './data'
import { createEvidenceRecords, createVerificationAudit } from './domain'
import { clearWorkspace, createInitialWorkspace, loadWorkspace, saveWorkspace } from './repository'
import type { NewEvidence, WorkspaceState } from './types'

const ACTOR = 'Maya Chen'
const initialState = createInitialWorkspace(initialTimeline, initialAuditEntries)

function makeId(prefix: string) {
  return globalThis.crypto?.randomUUID?.() ?? `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function useWorkspace() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => {
    if (typeof window === 'undefined') return initialState
    return loadWorkspace(window.localStorage, initialState)
  })
  const workspaceRef = useRef(workspace)
  const [storageStatus, setStorageStatus] = useState<'saved' | 'error'>('saved')

  function commit(next: WorkspaceState) {
    workspaceRef.current = next
    setWorkspace(next)
    setStorageStatus(saveWorkspace(window.localStorage, next) ? 'saved' : 'error')
  }

  function addEvidence(caseId: string, evidence: NewEvidence) {
    const now = new Date().toISOString()
    const records = createEvidenceRecords(evidence, caseId, {
      id: makeId('event'), auditId: makeId('audit'), actor: ACTOR, now,
    })
    const current = workspaceRef.current
    commit({
      ...current,
      events: [...current.events, records.event],
      auditEntries: [records.auditEntry, ...current.auditEntries],
    })
    return records.event
  }

  function verifyEvidence(eventId: string) {
    const current = workspaceRef.current
    const event = current.events.find((item) => item.id === eventId)
    if (!event || event.verification === 'Human verified') return
    const now = new Date().toISOString()
    const auditEntry = createVerificationAudit(event, { id: makeId('audit'), actor: ACTOR, now })
    commit({
      ...current,
      events: current.events.map((item) => item.id === eventId
        ? { ...item, verification: 'Human verified', confidence: 1 }
        : item),
      auditEntries: [auditEntry, ...current.auditEntries],
    })
  }

  function resetWorkspace() {
    clearWorkspace(window.localStorage)
    workspaceRef.current = initialState
    setWorkspace(initialState)
    setStorageStatus('saved')
  }

  return { ...workspace, storageStatus, addEvidence, verifyEvidence, resetWorkspace }
}
