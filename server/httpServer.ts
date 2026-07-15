import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { auditEntries, cases, timeline } from '../src/data'
import type { NewEvidence } from '../src/types'
import { CaseStoreError, InMemoryCaseStore, type StoreDependencies } from './caseStore'

const MAX_BODY_BYTES = 1_000_000

export function createCaseTraceServer(dependencies: StoreDependencies = defaultDependencies()) {
  const store = new InMemoryCaseStore(cases, timeline, auditEntries, dependencies)

  return createServer(async (request, response) => {
    setCommonHeaders(response)
    if (request.method === 'OPTIONS') return sendEmpty(response, 204)

    try {
      const url = new URL(request.url ?? '/', 'http://localhost')
      if (request.method === 'GET' && url.pathname === '/v1/health') {
        return sendJson(response, 200, { status: 'ok', persistence: 'memory' })
      }
      if (request.method === 'GET' && url.pathname === '/v1/cases') {
        return sendJson(response, 200, { data: store.listCases() })
      }

      const timelineMatch = url.pathname.match(/^\/v1\/cases\/([^/]+)\/timeline$/)
      if (request.method === 'GET' && timelineMatch) {
        return sendJson(response, 200, { data: store.getTimeline(decodeURIComponent(timelineMatch[1])) })
      }

      const auditMatch = url.pathname.match(/^\/v1\/cases\/([^/]+)\/audit-entries$/)
      if (request.method === 'GET' && auditMatch) {
        return sendJson(response, 200, { data: store.getAuditEntries(decodeURIComponent(auditMatch[1])) })
      }

      const evidenceMatch = url.pathname.match(/^\/v1\/cases\/([^/]+)\/evidence$/)
      if (request.method === 'POST' && evidenceMatch) {
        const idempotencyKey = request.headers['idempotency-key']
        if (typeof idempotencyKey !== 'string' || idempotencyKey.length < 8) {
          return sendProblem(response, 400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key must contain at least 8 characters.')
        }
        const evidence = await readJsonBody<NewEvidence>(request)
        const created = store.addEvidence({
          caseId: decodeURIComponent(evidenceMatch[1]),
          evidence,
          actor: actorFrom(request),
          idempotencyKey,
        })
        return sendJson(response, 201, created)
      }

      const verificationMatch = url.pathname.match(/^\/v1\/timeline-events\/([^/]+)\/verification$/)
      if (request.method === 'PUT' && verificationMatch) {
        const updated = store.verifyEvidence(decodeURIComponent(verificationMatch[1]), actorFrom(request))
        return sendJson(response, 200, updated)
      }

      return sendProblem(response, 404, 'ROUTE_NOT_FOUND', 'Route not found.')
    } catch (error) {
      if (error instanceof CaseStoreError) return sendProblem(response, error.status, error.code, error.message)
      if (error instanceof RequestError) return sendProblem(response, error.status, error.code, error.message)
      console.error(error)
      return sendProblem(response, 500, 'INTERNAL_ERROR', 'An unexpected error occurred.')
    }
  })
}

class RequestError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message) }
}

async function readJsonBody<T>(request: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > MAX_BODY_BYTES) throw new RequestError(413, 'BODY_TOO_LARGE', 'Request body exceeds 1 MB.')
    chunks.push(buffer)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as T
  } catch {
    throw new RequestError(400, 'INVALID_JSON', 'Request body must be valid JSON.')
  }
}

function actorFrom(request: IncomingMessage) {
  const value = request.headers['x-actor-name']
  return typeof value === 'string' && value.trim() ? value.trim() : 'Local demo user'
}

function defaultDependencies(): StoreDependencies {
  let sequence = 0
  return {
    makeId: (prefix) => `${prefix}-${Date.now()}-${++sequence}`,
    now: () => new Date().toISOString(),
  }
}

function setCommonHeaders(response: ServerResponse) {
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Idempotency-Key, X-Actor-Name')
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Cache-Control', 'no-store')
}

function sendJson(response: ServerResponse, status: number, value: unknown) {
  response.statusCode = status
  response.end(JSON.stringify(value))
}

function sendProblem(response: ServerResponse, status: number, code: string, message: string) {
  return sendJson(response, status, { code, message })
}

function sendEmpty(response: ServerResponse, status: number) {
  response.statusCode = status
  response.end()
}
