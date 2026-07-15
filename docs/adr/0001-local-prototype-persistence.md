# ADR 0001: Versioned local persistence for the prototype

- Status: Accepted
- Date: 2026-07-15

## Context

The first prototype needs to support repeated usability sessions without requiring a backend that might prematurely fix the domain and authorization model. In-memory state loses investigator input on refresh and weakens the demo.

## Decision

Persist the workspace as one versioned JSON document in browser `localStorage`. Validate the schema boundary when loading, fall back to synthetic fixtures when data is corrupt or unknown, and surface write failure. Keep persistence behind repository functions so a future HTTP adapter does not leak into UI components.

Evidence additions create an event and an audit entry together before the next workspace document is committed. Verification similarly changes the event and appends an audit entry in one state transition.

## Consequences

Positive:

- Refresh-safe demos without backend deployment or user accounts
- Explicit migration/version boundary
- Fast deterministic repository tests
- Domain transition shape can inform a later transactional API

Negative:

- No multi-user concurrency or tenant isolation
- Storage is mutable and cannot support a legal audit claim
- Browser quota and privacy settings may prevent writes
- Whole-document writes will not scale to large evidence sets

## Exit criteria

Replace this repository when a validated workflow requires shared cases, real evidence files or authenticated users. The replacement must preserve domain transition tests and add server-side transaction, authorization and idempotency tests.
