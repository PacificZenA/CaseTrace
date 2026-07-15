import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createCaseTraceServer } from './httpServer'

describe('CaseTrace HTTP API', () => {
  let server: Server
  let baseUrl: string
  let sequence = 0

  beforeEach(async () => {
    sequence = 0
    server = createCaseTraceServer({
      makeId: (prefix) => `${prefix}-http-${++sequence}`,
      now: () => '2026-07-15T14:00:00.000Z',
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const address = server.address() as AddressInfo
    baseUrl = `http://127.0.0.1:${address.port}/v1`
  })

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  })

  it('reports health and returns visible cases', async () => {
    const health = await fetch(`${baseUrl}/health`)
    const cases = await fetch(`${baseUrl}/cases`)
    expect(await health.json()).toEqual({ status: 'ok', persistence: 'memory' })
    expect((await cases.json()).data).toHaveLength(3)
  })

  it('requires an idempotency key for evidence writes', async () => {
    const response = await fetch(`${baseUrl}/cases/case-1042/evidence`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    })
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'MISSING_IDEMPOTENCY_KEY' })
  })

  it('creates evidence once when an HTTP request is retried', async () => {
    const body = JSON.stringify({
      title: 'Signed disclosure received', detail: 'Compliance received the signed disclosure.',
      occurredAt: '2026-07-15T13:00:00.000Z', source: 'signed-disclosure.pdf', sourceType: 'Document',
    })
    const request = () => fetch(`${baseUrl}/cases/case-1042/evidence`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': 'request-http-1', 'x-actor-name': 'Maya Chen' },
      body,
    })
    const first = await request()
    const retry = await request()
    expect(first.status).toBe(201)
    expect(await retry.json()).toEqual(await first.json())

    const timeline = await fetch(`${baseUrl}/cases/case-1042/timeline`).then((response) => response.json())
    expect(timeline.data.filter((event: { title: string }) => event.title === 'Signed disclosure received')).toHaveLength(1)
  })

  it('returns stable problem responses for invalid JSON and unknown routes', async () => {
    const invalid = await fetch(`${baseUrl}/cases/case-1042/evidence`, {
      method: 'POST', headers: { 'idempotency-key': 'request-http-2' }, body: '{broken',
    })
    const missing = await fetch(`${baseUrl}/no-such-route`)
    expect(invalid.status).toBe(400)
    expect(await invalid.json()).toMatchObject({ code: 'INVALID_JSON' })
    expect(missing.status).toBe(404)
    expect(await missing.json()).toMatchObject({ code: 'ROUTE_NOT_FOUND' })
  })
})
