import { FormEvent, useMemo, useState } from 'react'
import {
  ArrowUpRight, Check, ChevronDown, CircleAlert, Clock3, Database, FileText,
  Fingerprint, Link2, Menu, MessageSquareText, Plus, Search, ShieldCheck,
  Sparkles, Users, X, History, LockKeyhole,
} from 'lucide-react'
import { cases } from './data'
import { filterTimeline, formatEventDate, validateEvidence } from './domain'
import { useWorkspace } from './useWorkspace'
import type { AuditEntry, CaseRecord, EventKind, NewEvidence, TimelineEvent } from './types'

const kinds: Array<EventKind | 'All'> = ['All', 'Message', 'Document', 'Meeting', 'Note']

function App() {
  const [selectedId, setSelectedId] = useState(cases[0].id)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<EventKind | 'All'>('All')
  const [composerOpen, setComposerOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const { events, auditEntries, syncStatus, syncError, addEvidence: persistEvidence, verifyEvidence } = useWorkspace()

  const selectedCase = cases.find((item) => item.id === selectedId) ?? cases[0]
  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? null
  const caseAudit = auditEntries.filter((entry) => entry.caseId === selectedId)
  const caseEvents = events.filter((event) => event.caseId === selectedId)
  const verifiedCount = caseEvents.filter((event) => event.verification === 'Human verified').length
  const visibleEvents = useMemo(
    () => filterTimeline(events, selectedId, query, kind),
    [events, selectedId, query, kind],
  )

  async function addEvidence(evidence: NewEvidence) {
    const event = await persistEvidence(selectedId, evidence)
    setComposerOpen(false)
    setSelectedEventId(event.id)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="mobile-menu icon-button" onClick={() => setNavOpen(!navOpen)} aria-label="Toggle case list">
          <Menu size={20} />
        </button>
        <a className="brand" href="#top" aria-label="CaseTrace home">
          <span className="brand-mark"><Fingerprint size={20} strokeWidth={1.8} /></span>
          <span>CASETRACE</span>
        </a>
        <div className="workspace-switcher">
          <span className="avatar avatar-warm">MC</span>
          <span>Maya’s workspace</span>
          <ChevronDown size={15} />
        </div>
        <div className="topbar-actions">
          <span className={`save-state ${syncStatus === 'error' ? 'save-error' : ''}`} title={syncError ?? undefined}>
            {syncStatus === 'error' ? <CircleAlert size={14} /> : <Database size={14} />}
            <span>{syncStatus === 'saved' ? 'Saved locally' : syncStatus === 'remote' ? 'API connected' : syncStatus === 'loading' ? 'Syncing' : 'Unable to sync'}</span>
          </span>
          <button className="quiet-button"><CircleAlert size={17} /> Product preview</button>
          <span className="avatar">MC</span>
        </div>
      </header>

      <div className="workspace">
        <aside className={`case-sidebar ${navOpen ? 'is-open' : ''}`}>
          <div className="sidebar-heading">
            <div>
              <span className="eyebrow">INVESTIGATIONS</span>
              <h2>Active cases</h2>
            </div>
            <button className="icon-button" aria-label="Create case"><Plus size={19} /></button>
          </div>
          <div className="case-list">
            {cases.map((item) => (
              <button
                key={item.id}
                className={`case-card ${selectedId === item.id ? 'selected' : ''}`}
                onClick={() => { setSelectedId(item.id); setQuery(''); setKind('All'); setNavOpen(false) }}
              >
                <span className="case-card-top">
                  <span className="case-ref">{item.reference}</span>
                  <span className={`priority priority-${item.priority.toLowerCase()}`}>{item.priority}</span>
                </span>
                <strong>{item.title}</strong>
                <span className="case-status"><span className="status-dot" />{item.status}</span>
                <span className="case-meta">{item.owner} · {item.updatedAt}</span>
              </button>
            ))}
          </div>
          <div className="sidebar-foot">
            <ShieldCheck size={18} />
            <p><strong>Demo workspace</strong><br />Synthetic evidence only</p>
          </div>
        </aside>

        <main className="case-main" id="top">
          <section className="case-header">
            <div className="case-title-row">
              <div>
                <div className="case-kicker"><span>{selectedCase.reference}</span><span>•</span><span>{selectedCase.status}</span></div>
                <h1>{selectedCase.title}</h1>
                <p>{selectedCase.summary}</p>
              </div>
              <button className="primary-button" onClick={() => setComposerOpen(true)}><Plus size={17} /> Add evidence</button>
            </div>
            <div className="case-facts">
              <div><span className="fact-label">OWNER</span><span><span className="avatar mini">MC</span>{selectedCase.owner}</span></div>
              <div><span className="fact-label">PARTICIPANTS</span><span><Users size={16} />{selectedCase.participants.length} linked</span></div>
              <div><span className="fact-label">AUDIT STATE</span><span className="verified"><Check size={15} />{verifiedCount}/{caseEvents.length} verified</span></div>
              <button className="open-details" onClick={() => setDetailsOpen(true)}>Case details <ArrowUpRight size={15} /></button>
            </div>
          </section>

          <section className="timeline-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">CHRONOLOGY</span>
                <h2>Evidence timeline <span>{caseEvents.length}</span></h2>
              </div>
              <p>Claims are ordered by when they occurred, not when they were uploaded.</p>
            </div>

            <div className="filterbar">
              <label className="search-box">
                <Search size={17} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search this timeline" />
                {query && <button onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>}
              </label>
              <div className="kind-tabs" aria-label="Filter by evidence type">
                {kinds.map((item) => (
                  <button key={item} className={kind === item ? 'active' : ''} onClick={() => setKind(item)}>{item}</button>
                ))}
              </div>
            </div>

            <div className="timeline" aria-live="polite">
              {visibleEvents.length === 0 ? (
                <div className="empty-state"><Search size={24} /><h3>No matching evidence</h3><p>Try a broader search or another source type.</p></div>
              ) : visibleEvents.map((event, index) => (
                <article className="timeline-item" key={event.id}>
                  <div className="timeline-rail">
                    <span className={`event-icon event-${event.sourceType.toLowerCase()}`}>{iconFor(event.sourceType)}</span>
                    {index < visibleEvents.length - 1 && <span className="rail-line" />}
                  </div>
                  <div className="event-card">
                    <div className="event-card-head">
                      <div>
                        <span className="event-date"><Clock3 size={14} />{formatEventDate(event.occurredAt)}</span>
                        <h3>{event.title}</h3>
                      </div>
                      <VerificationBadge value={event.verification} confidence={event.confidence} />
                    </div>
                    <p>{event.detail}</p>
                    <button className="source-link" onClick={() => setSelectedEventId(event.id)}><Link2 size={14} />{event.source}<span>{event.sourceType}</span></button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>

      {composerOpen && <EvidenceComposer onClose={() => setComposerOpen(false)} onSubmit={addEvidence} />}
      {detailsOpen && <CaseDetailsDrawer caseRecord={selectedCase} events={caseEvents} auditEntries={caseAudit} onClose={() => setDetailsOpen(false)} />}
      {selectedEvent && <EvidenceDrawer event={selectedEvent} onClose={() => setSelectedEventId(null)} onVerify={() => verifyEvidence(selectedEvent.id)} />}
    </div>
  )
}

function iconFor(kind: EventKind) {
  if (kind === 'Message') return <MessageSquareText size={18} />
  if (kind === 'Document') return <FileText size={18} />
  if (kind === 'Meeting') return <Users size={18} />
  return <FileText size={18} />
}

function VerificationBadge({ value, confidence }: { value: TimelineEvent['verification']; confidence: number }) {
  return (
    <span className={`verification verification-${value.toLowerCase().replace(' ', '-')}`}>
      {value === 'AI extracted' ? <Sparkles size={13} /> : value === 'Human verified' ? <Check size={13} /> : <CircleAlert size={13} />}
      {value}{value === 'AI extracted' && ` · ${Math.round(confidence * 100)}%`}
    </span>
  )
}

function EvidenceComposer({ onClose, onSubmit }: { onClose: () => void; onSubmit: (value: NewEvidence) => Promise<void> }) {
  const [form, setForm] = useState<NewEvidence>({
    title: '', detail: '', occurredAt: new Date().toISOString().slice(0, 16), source: '', sourceType: 'Document',
  })
  const [errors, setErrors] = useState<ReturnType<typeof validateEvidence>>({})
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const nextErrors = validateEvidence(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    setSubmitting(true)
    try { await onSubmit({ ...form, occurredAt: new Date(form.occurredAt).toISOString() }) }
    catch { /* The workspace status exposes the API error while the form stays open. */ }
    finally { setSubmitting(false) }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="composer" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="evidence-composer-title">
        <div className="composer-head">
          <div><span className="eyebrow">NEW TIMELINE ITEM</span><h2 id="evidence-composer-title">Add evidence</h2></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button>
        </div>
        <p className="composer-note"><CircleAlert size={16} />Manual entries start unverified and are saved only in this browser.</p>
        <label>Event title<input required autoFocus maxLength={120} aria-invalid={Boolean(errors.title)} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What happened?" />{errors.title && <span className="field-error">{errors.title}</span>}</label>
        <label>Description<textarea maxLength={1000} aria-invalid={Boolean(errors.detail)} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} placeholder="Add the relevant facts, without interpretation." />{errors.detail && <span className="field-error">{errors.detail}</span>}</label>
        <div className="form-grid">
          <label>Occurred at<input required type="datetime-local" aria-invalid={Boolean(errors.occurredAt)} value={form.occurredAt} onChange={(e) => setForm({ ...form, occurredAt: e.target.value })} />{errors.occurredAt && <span className="field-error">{errors.occurredAt}</span>}</label>
          <label>Evidence type<select value={form.sourceType} onChange={(e) => setForm({ ...form, sourceType: e.target.value as EventKind })}>{kinds.slice(1).map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
        <label>Source reference<input required aria-invalid={Boolean(errors.source)} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Filename, message, or note" />{errors.source && <span className="field-error">{errors.source}</span>}</label>
        <div className="composer-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit" disabled={submitting}>{submitting ? 'Adding…' : 'Add to timeline'}</button></div>
      </form>
    </div>
  )
}

function CaseDetailsDrawer({
  caseRecord, events, auditEntries, onClose,
}: { caseRecord: CaseRecord; events: TimelineEvent[]; auditEntries: AuditEntry[]; onClose: () => void }) {
  const verified = events.filter((event) => event.verification === 'Human verified').length
  const aiExtracted = events.filter((event) => event.verification === 'AI extracted').length

  return (
    <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="detail-drawer" role="dialog" aria-modal="true" aria-label="Case details">
        <div className="drawer-head">
          <div><span className="eyebrow">{caseRecord.reference}</span><h2>{caseRecord.title}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close case details"><X size={19} /></button>
        </div>
        <p className="drawer-summary">{caseRecord.summary}</p>

        <div className="drawer-stats">
          <div><strong>{events.length}</strong><span>Timeline events</span></div>
          <div><strong>{verified}</strong><span>Human verified</span></div>
          <div><strong>{aiExtracted}</strong><span>AI extracted</span></div>
        </div>

        <section className="drawer-section">
          <h3><Users size={16} /> Participants</h3>
          <div className="participant-list">{caseRecord.participants.map((participant) => <span key={participant}>{participant}</span>)}</div>
        </section>

        <section className="drawer-section">
          <div className="drawer-section-title"><h3><History size={16} /> Audit activity</h3><span>{auditEntries.length} records</span></div>
          {auditEntries.length === 0 ? <p className="muted-copy">No audit activity for this case yet.</p> : (
            <div className="audit-list">{auditEntries.map((entry) => (
              <article key={entry.id}>
                <span className="audit-mark"><Check size={13} /></span>
                <div><strong>{entry.action}</strong><p>{entry.detail}</p><small>{entry.actor} · {formatEventDate(entry.occurredAt)}</small></div>
              </article>
            ))}</div>
          )}
        </section>

        <div className="local-data-note"><LockKeyhole size={17} /><p><strong>Local prototype storage</strong><br />This device only. No data has been sent to a server.</p></div>
      </aside>
    </div>
  )
}

function EvidenceDrawer({ event, onClose, onVerify }: { event: TimelineEvent; onClose: () => void; onVerify: () => void }) {
  return (
    <div className="drawer-backdrop" onMouseDown={(mouseEvent) => mouseEvent.target === mouseEvent.currentTarget && onClose()}>
      <aside className="detail-drawer evidence-drawer" role="dialog" aria-modal="true" aria-label="Evidence details">
        <div className="drawer-head">
          <div><span className="eyebrow">EVIDENCE RECORD</span><h2>{event.title}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close evidence details"><X size={19} /></button>
        </div>
        <VerificationBadge value={event.verification} confidence={event.confidence} />
        <p className="drawer-summary">{event.detail || 'No description was provided.'}</p>

        <dl className="evidence-fields">
          <div><dt>Event occurred</dt><dd>{formatEventDate(event.occurredAt)}</dd></div>
          <div><dt>Source reference</dt><dd><FileText size={15} />{event.source}</dd></div>
          <div><dt>Source type</dt><dd>{event.sourceType}</dd></div>
          <div><dt>Added by</dt><dd>{event.addedBy ?? 'Imported fixture'}</dd></div>
          <div><dt>Ingested</dt><dd>{event.ingestedAt ? formatEventDate(event.ingestedAt) : 'Before audit tracking'}</dd></div>
        </dl>

        <div className="provenance-callout">
          <ShieldCheck size={20} />
          <div><strong>Provenance is visible, not guaranteed</strong><p>This prototype links a reference. It does not yet store the original file, content hash, or custody history.</p></div>
        </div>

        {event.verification !== 'Human verified' && (
          <button className="primary-button drawer-action" onClick={onVerify}><Check size={16} /> Mark human verified</button>
        )}
      </aside>
    </div>
  )
}

export default App
