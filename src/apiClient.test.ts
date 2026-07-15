import { describe, expect, it, vi } from 'vitest'
import { ApiError, createApiClient } from './apiClient'

describe('API client', () => {
  it('adds required idempotency and actor headers', async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'event-1' }), { status: 201 }))
    const client = createApiClient('/v1', request)
    await client.addEvidence('case-1042', {
      title: 'Evidence added', detail: '', occurredAt: '2026-07-15T12:00:00Z', source: 'note.txt', sourceType: 'Note',
    }, 'request-123')
    expect(request).toHaveBeenCalledWith('/v1/cases/case-1042/evidence', expect.objectContaining({
      headers: expect.objectContaining({ 'idempotency-key': 'request-123', 'x-actor-name': 'Maya Chen' }),
    }))
  })

  it('turns problem responses into typed errors', async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'CASE_NOT_FOUND', message: 'Case not found.' }), { status: 404 }))
    const client = createApiClient('/v1', request)
    await expect(client.getTimeline('missing')).rejects.toEqual(expect.objectContaining<Partial<ApiError>>({ status: 404, code: 'CASE_NOT_FOUND' }))
  })
})
