# CaseTrace status

Updated: 2026-07-15

## Working now

- Three synthetic cases and a source-linked chronological timeline
- Composed full-text and evidence-type filters
- Evidence validation for title, source and event time
- Browser persistence with schema-version and corruption fallback
- Evidence detail view with explicit provenance limitations
- Human verification that writes a linked audit entry
- Case detail view with verification counts, participants and audit activity
- Responsive desktop/mobile layouts
- OpenAPI 3.1 contract for cases, evidence, timelines, audit activity and verification
- Framework-free service layer with idempotent evidence writes and verification
- Runnable local HTTP API with stable JSON problem responses
- Typed frontend API adapter with problem-error parsing and idempotency headers
- Selectable API-backed UI mode with initial hydration, remote mutations and sync status
- GitHub Actions quality gate for contract validation, lint, tests and production build
- Eighteen automated domain, repository, service and HTTP tests

## Demonstrated, not production-ready

- Audit entries are append-style in the UI but mutable in browser storage.
- Sources are references, not uploaded originals with hashes.
- The current actor is a fixture; there is no authentication or authorization.
- AI-extracted labels are synthetic; no model is called.
- Browser persistence is device-local and has no concurrency behavior.

## Next engineering slice

1. Add a small relational backend with tenant-scoped queries.
2. Replace the in-memory API store with PostgreSQL while preserving the service contract.
3. Store original synthetic evidence plus SHA-256 content hashes.
4. Move idempotency records into the database and make ingestion asynchronous.
5. Add contract and end-to-end tests across the real API boundary.

## Next product slice

Run three problem interviews before selecting the first ingestion integration. The product should not add email, file-drive or chat ingestion based only on implementation convenience.
