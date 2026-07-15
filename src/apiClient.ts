import type { AuditEntry, CaseRecord, NewEvidence, TimelineEvent } from './types'

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message) }
}

export function createApiClient(
  baseUrl = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8787/v1',
  request: typeof fetch = fetch,
) {
  async function call<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await request(`${baseUrl}${path}`, init)
    const body = await response.json()
    if (!response.ok) throw new ApiError(response.status, body.code ?? 'UNKNOWN_ERROR', body.message ?? 'Request failed.')
    return body as T
  }

  return {
    async listCases() { return (await call<{ data: CaseRecord[] }>('/cases')).data },
    async getTimeline(caseId: string) { return (await call<{ data: TimelineEvent[] }>(`/cases/${encodeURIComponent(caseId)}/timeline`)).data },
    async getAuditEntries(caseId: string) { return (await call<{ data: AuditEntry[] }>(`/cases/${encodeURIComponent(caseId)}/audit-entries`)).data },
    addEvidence(caseId: string, evidence: NewEvidence, idempotencyKey: string) {
      return call<TimelineEvent>(`/cases/${encodeURIComponent(caseId)}/evidence`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': idempotencyKey, 'x-actor-name': 'Maya Chen' },
        body: JSON.stringify(evidence),
      })
    },
    verifyEvidence(eventId: string) {
      return call<TimelineEvent>(`/timeline-events/${encodeURIComponent(eventId)}/verification`, {
        method: 'PUT', headers: { 'x-actor-name': 'Maya Chen' },
      })
    },
  }
}
