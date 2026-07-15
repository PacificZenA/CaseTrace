import { useEffect, useRef, useState } from 'react'
import { createApiClient, ApiError } from './apiClient'
import { auditEntries as initialAuditEntries, timeline as initialTimeline } from './data'
import { createEvidenceRecords, createVerificationAudit } from './domain'
import { createInitialWorkspace, loadWorkspace, saveWorkspace } from './repository'
import type { NewEvidence, TimelineEvent, WorkspaceState } from './types'

const ACTOR = 'Maya Chen'
const initialState = createInitialWorkspace(initialTimeline, initialAuditEntries)
const api = createApiClient()

function makeId(prefix: string) {
  return globalThis.crypto?.randomUUID?.() ?? `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function useWorkspace() {
  const remote = import.meta.env.VITE_DATA_SOURCE === 'api'
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => remote
    ? initialState
    : loadWorkspace(window.localStorage, initialState))
  const workspaceRef = useRef(workspace)
  const [syncStatus, setSyncStatus] = useState<'saved' | 'loading' | 'remote' | 'error'>(remote ? 'loading' : 'saved')
  const [syncError, setSyncError] = useState<string | null>(null)

  useEffect(() => {
    if (!remote) return
    let active = true
    void (async () => {
      try {
        const caseRecords = await api.listCases()
        const [timelines, audits] = await Promise.all([
          Promise.all(caseRecords.map((item) => api.getTimeline(item.id))),
          Promise.all(caseRecords.map((item) => api.getAuditEntries(item.id))),
        ])
        if (!active) return
        const next = createInitialWorkspace(timelines.flat(), audits.flat())
        workspaceRef.current = next
        setWorkspace(next)
        setSyncStatus('remote')
      } catch (error) {
        if (!active) return
        setSyncStatus('error')
        setSyncError(messageFrom(error))
      }
    })()
    return () => { active = false }
  }, [remote])

  function commitLocal(next: WorkspaceState) {
    workspaceRef.current = next
    setWorkspace(next)
    setSyncStatus(saveWorkspace(window.localStorage, next) ? 'saved' : 'error')
  }

  async function addEvidence(caseId: string, evidence: NewEvidence): Promise<TimelineEvent> {
    if (remote) {
      setSyncStatus('loading')
      try {
        const event = await api.addEvidence(caseId, evidence, makeId('request'))
        const auditEntries = await api.getAuditEntries(caseId)
        const current = workspaceRef.current
        const next = {
          ...current,
          events: [...current.events.filter((item) => item.id !== event.id), event],
          auditEntries: [...current.auditEntries.filter((item) => item.caseId !== caseId), ...auditEntries],
        }
        workspaceRef.current = next
        setWorkspace(next)
        setSyncStatus('remote')
        return event
      } catch (error) {
        setSyncStatus('error'); setSyncError(messageFrom(error)); throw error
      }
    }

    const now = new Date().toISOString()
    const records = createEvidenceRecords(evidence, caseId, {
      id: makeId('event'), auditId: makeId('audit'), actor: ACTOR, now,
    })
    const current = workspaceRef.current
    commitLocal({ ...current, events: [...current.events, records.event], auditEntries: [records.auditEntry, ...current.auditEntries] })
    return records.event
  }

  async function verifyEvidence(eventId: string) {
    const current = workspaceRef.current
    const event = current.events.find((item) => item.id === eventId)
    if (!event || event.verification === 'Human verified') return
    if (remote) {
      setSyncStatus('loading')
      try {
        const updated = await api.verifyEvidence(eventId)
        const auditEntries = await api.getAuditEntries(event.caseId)
        const next = {
          ...current,
          events: current.events.map((item) => item.id === eventId ? updated : item),
          auditEntries: [...current.auditEntries.filter((item) => item.caseId !== event.caseId), ...auditEntries],
        }
        workspaceRef.current = next; setWorkspace(next); setSyncStatus('remote')
      } catch (error) {
        setSyncStatus('error'); setSyncError(messageFrom(error))
      }
      return
    }
    const now = new Date().toISOString()
    const auditEntry = createVerificationAudit(event, { id: makeId('audit'), actor: ACTOR, now })
    commitLocal({
      ...current,
      events: current.events.map((item) => item.id === eventId ? { ...item, verification: 'Human verified', confidence: 1 } : item),
      auditEntries: [auditEntry, ...current.auditEntries],
    })
  }

  return { ...workspace, syncStatus, syncError, addEvidence, verifyEvidence }
}

function messageFrom(error: unknown) {
  if (error instanceof ApiError) return error.message
  return error instanceof Error ? error.message : 'Unable to reach the CaseTrace API.'
}
