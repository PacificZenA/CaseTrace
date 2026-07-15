import { randomUUID } from 'node:crypto'
import { createCaseTraceServer } from './httpServer'

const port = Number(process.env.PORT ?? 8787)
const server = createCaseTraceServer({
  makeId: (prefix) => `${prefix}-${randomUUID()}`,
  now: () => new Date().toISOString(),
})
server.listen(port, '127.0.0.1', () => {
  console.log(`CaseTrace API listening on http://127.0.0.1:${port}/v1`)
})

function shutdown() {
  server.close(() => process.exit(0))
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
