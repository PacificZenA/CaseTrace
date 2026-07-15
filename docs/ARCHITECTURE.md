# CaseTrace architecture

## 1. Architectural goals

- Preserve the distinction between evidence, extracted claims and human decisions.
- Make provenance a required field, not optional UI decoration.
- Keep the first prototype replaceable while defining stable domain boundaries.
- Avoid inventing backend guarantees in a front-end demo.

## 2. MVP structure

```text
Browser
  React UI
    case queue
    timeline + filters
    evidence composer
  application state
    workspace hook
    versioned browser repository
  domain
    Case, TimelineEvent, EvidenceSource, AuditEntry
```

The MVP uses typed fixtures plus a versioned `localStorage` repository. UI components consume domain objects rather than raw API responses, leaving a clean seam for a repository/API adapter. Invalid or unknown stored schemas fall back to fixtures; quota/privacy write failures surface in the header.

## 3. Target production shape

```text
Web client
  -> API / BFF
      -> Case service (PostgreSQL)
      -> Evidence service (object storage + metadata)
      -> Ingestion workers (queue)
      -> Extraction service (model gateway)
      -> Append-only audit log
```

Recommended early deployment: a modular monolith plus asynchronous workers. Separate services are boundaries in code first; splitting deployments before scale or team ownership requires it would add operational cost without user value.

The repository now includes two pre-deployment artifacts for that direction:

- `api/openapi.yaml` defines the HTTP contract and error shapes.
- `server/caseStore.ts` implements the framework-independent service transition rules, including idempotency behavior.

The service currently uses memory and synthetic fixtures. It deliberately does not claim tenant isolation or durability until those guarantees exist in database queries and tests.

## 4. Domain model

- **Case:** investigation container, status, priority, owner and participants.
- **EvidenceSource:** original file/message record, content hash, custody metadata and storage reference.
- **TimelineEvent:** a claim that something happened at an event time; links to one or more evidence sources.
- **Extraction:** machine-generated candidate fields with model/version/prompt metadata.
- **Verification:** a human decision accepting, editing or rejecting an extraction.
- **AuditEntry:** append-only record of who changed what and when.

In the prototype, “append-only” is a domain behavior rather than a storage guarantee: UI actions append audit entries, but a user can still edit browser storage. Production claims require server-side authorization and immutable retention controls.

Three timestamps must remain separate:

- `occurredAt`: when the described event happened
- `sourceCreatedAt`: when the source was created or sent
- `ingestedAt`: when CaseTrace received it

## 5. API direction

Initial resource endpoints:

```text
GET    /v1/cases
GET    /v1/cases/:caseId
GET    /v1/cases/:caseId/timeline
POST   /v1/cases/:caseId/evidence
PATCH  /v1/timeline-events/:eventId/verification
GET    /v1/evidence/:evidenceId
```

Mutations should accept an idempotency key. Timeline pagination should use a stable cursor combining `occurredAt` and ID.

## 6. Security and trust

- Tenant-scoped authorization on every query; never rely on client-provided tenant IDs.
- Envelope encryption for evidence objects and managed key rotation.
- Malware scanning and content-type validation before processing uploads.
- Short-lived signed URLs for source access.
- Append-only audit records for evidence and verification changes.
- Model providers receive the minimum required text; retention settings are explicit.
- AI output is untrusted input and cannot directly overwrite verified facts.

## 7. Testing strategy

- Domain tests: chronology, confidence and provenance invariants
- Repository tests: schema fallback, malformed records and storage failure
- Component tests: composed search/filter behavior and form validation
- Contract tests: client adapter against an OpenAPI schema
- Integration tests: database authorization and idempotent ingestion
- End-to-end tests: upload → extraction → review → audit record
- Security tests: tenant isolation, signed URL expiry and malicious file fixtures

## 8. Decisions deferred intentionally

- Database vendor beyond relational requirements
- Model provider and embedding/search stack
- Authentication vendor
- Event bus vs managed queue
- Multi-region and data residency design

Those decisions need customer, compliance and volume evidence. Deferring them is an architectural decision, not missing work.
