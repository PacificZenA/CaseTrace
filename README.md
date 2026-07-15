# CaseTrace

CaseTrace turns scattered evidence into a chronological, source-linked case record. The MVP is an interactive front-end prototype for investigation and compliance teams.

## Run locally

```bash
npm install
npm run dev
```

Quality checks:

```bash
npm run lint
npm test
npm run build
```

Or run the complete gate:

```bash
npm run check
```

The same gate runs in GitHub Actions on every push and pull request.

## Run the local API

In a second terminal:

```bash
npm run dev:api
```

The in-memory API listens at `http://127.0.0.1:8787/v1`. Quick health check in PowerShell:

```powershell
Invoke-RestMethod http://127.0.0.1:8787/v1/health
```

The UI defaults to its browser repository. To run it against the HTTP API, copy `.env.example` to `.env`, set `VITE_DATA_SOURCE=api`, then start both `npm run dev:api` and `npm run dev`.

The typed adapter reads `VITE_API_URL`. API mode shows loading, connected and error states; failed remote writes remain failed instead of silently becoming local-only records.

## What is included

- A case queue with priority and status
- A source-linked event timeline
- Evidence provenance and confidence indicators
- Timeline search and type filters
- Validated evidence entry persisted in the browser
- Evidence details and explicit human verification
- Append-style audit activity for additions and verification
- Product requirements and architecture decisions in `docs/`

This first slice is deliberately front-end only. Browser storage makes the demo durable across refreshes, but it is not presented as a production database or immutable audit log. The seams for API persistence, identity, ingestion and AI-assisted extraction are documented without pretending those systems already exist.

## Project documents

- [Product requirements](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Portfolio rationale](docs/PORTFOLIO.md)
- [Current status](docs/STATUS.md)
- [ADR: local-first prototype persistence](docs/adr/0001-local-prototype-persistence.md)
- [OpenAPI contract](api/openapi.yaml)

## Backend boundary

`server/caseStore.ts` is a framework-free service-layer prototype. It exercises atomic evidence/audit transitions, idempotency conflicts and idempotent verification before a database or HTTP framework is selected. It is not yet a running production server.
