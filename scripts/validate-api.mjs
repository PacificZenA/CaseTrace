import fs from 'node:fs'
import YAML from 'yaml'

const contract = YAML.parse(fs.readFileSync(new URL('../api/openapi.yaml', import.meta.url), 'utf8'))
const requiredOperations = [
  ['GET', '/health'],
  ['GET', '/cases'],
  ['GET', '/cases/{caseId}/timeline'],
  ['GET', '/cases/{caseId}/audit-entries'],
  ['POST', '/cases/{caseId}/evidence'],
  ['PUT', '/timeline-events/{eventId}/verification'],
]

if (contract.openapi !== '3.1.0') throw new Error('Expected OpenAPI 3.1.0.')
for (const [method, path] of requiredOperations) {
  if (!contract.paths?.[path]?.[method.toLowerCase()]) {
    throw new Error(`Missing ${method} ${path}.`)
  }
}

console.log(`OpenAPI contract parsed: ${requiredOperations.length} required operations present.`)
