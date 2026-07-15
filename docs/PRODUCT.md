# CaseTrace product requirements

## 1. Product thesis

Investigation work breaks down when facts live in email, documents, screenshots and personal notes. CaseTrace gives a reviewer one chronological record in which every claim points back to evidence.

The first target user is a small internal investigations or compliance team handling employee, vendor or policy cases. This is a narrow starting point, not a claim that the product already satisfies legal chain-of-custody requirements.

## 2. User and problem

**Primary user:** investigator or compliance analyst managing 5–30 active cases.

**Job to be done:** “When I receive evidence from several sources, help me reconstruct what happened and show where each fact came from, so another reviewer can verify my conclusion quickly.”

Current pain:

- Evidence is copied into documents and loses provenance.
- Dates in documents differ from upload dates and are easy to confuse.
- Handoffs require a long verbal explanation.
- AI summaries can sound certain even when the source is ambiguous.

## 3. MVP scope

The MVP proves one loop:

1. Open a case from the queue.
2. Review events in chronological order.
3. Filter events and inspect the linked source and confidence.
4. Add a new evidence item to the timeline.
5. See the case audit state update.

Included:

- Case queue, owner, priority and status
- Timeline events with event time, source, type and confidence
- Search and type filtering
- Manual evidence entry
- Explicit “AI extracted” vs “human verified” state
- Empty, loading and error states in the component contract

Not included yet:

- Authentication, permissions or organizations
- Real file upload, OCR or email integrations
- AI extraction and entity resolution
- Immutable evidence storage or cryptographic chain of custody
- Collaboration, comments, exports or notifications

## 4. Core requirements

| ID | Requirement | Acceptance signal |
| --- | --- | --- |
| CT-01 | User can select an active case | Header and timeline update without navigation loss |
| CT-02 | User can trace an event to its source | Every event exposes source name and provenance state |
| CT-03 | User can narrow a long timeline | Search and event-type filter compose correctly |
| CT-04 | User can add evidence manually | Valid entry appears immediately and form resets |
| CT-05 | System must not disguise inference as fact | Confidence and verification labels are always visible |
| CT-06 | Layout supports desk review | Usable at 1280 px and collapses cleanly below 900 px |
| CT-07 | Prototype work survives a refresh | Valid evidence and verification activity reload from browser storage |
| CT-08 | Human verification is auditable | Verification changes the event state and creates a linked audit record |

## 5. Success measures

For a five-user design-partner test:

- Median time to answer “what happened and why do we believe it?” under 3 minutes
- At least 90% of timeline claims opened with the correct source on first attempt
- At least 4 of 5 users can add evidence without instruction
- No user mistakes AI-extracted content for human-verified content

These are hypotheses to test, not vanity metrics. A portfolio-quality next step is to record sessions, publish the findings and show which design decisions changed.

## 6. Key risks

- **Trust:** an attractive timeline can make weak evidence feel authoritative.
- **Security:** real cases contain sensitive personal and company data.
- **Chronology:** event time, source creation time and ingestion time are distinct.
- **Entity resolution:** two names may refer to one person, or one name to two people.
- **Compliance:** auditability and retention rules vary by jurisdiction and customer.

The MVP addresses trust through visible provenance, verification and an audit activity view. The activity log is mutable browser data and does not claim legal immutability.

## 7. Next validation steps

1. Interview three investigators or compliance analysts using the clickable prototype.
2. Test a synthetic 30-event case and observe where users lose context.
3. Validate the event/source data model before adding a database.
4. Implement one real ingestion path only after users identify the highest-value source.
