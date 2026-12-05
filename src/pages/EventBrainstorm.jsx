import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { theme as t } from '../theme'
import { Icon } from '../components/Icon'

const EVENT_TYPES = [
  'Brand activation', 'Product launch', 'Immersive pop-up',
  'Community gathering', 'Gala / fundraiser', 'Workshop / masterclass',
  'Corporate experience', 'Art or cultural event', 'Wellness event',
  'Seasonal / holiday event',
]

const BUDGETS = [
  'Under $5K', '$5K – $15K', '$15K – $30K',
  '$30K – $75K', '$75K – $150K', '$150K+',
]

const s = {
  card: { backgroundColor: t.colors.bgCard, borderRadius: t.radius.card, border: `0.5px solid ${t.colors.border}`, padding: '22px 24px', marginBottom: '16px' },
  sectionLabel: { fontSize: '11px', fontWeight: '500', letterSpacing: '0.1em', textTransform: 'uppercase', color: t.colors.textTertiary, marginBottom: '12px' },
  grid2: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '14px', marginBottom: '20px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '12px', fontWeight: '500', color: t.colors.textSecondary },
  input: { fontFamily: 'inherit', fontSize: '14px', color: t.colors.textPrimary, background: t.colors.bgHover, border: `0.5px solid ${t.colors.border}`, borderRadius: t.radius.full, padding: '10px 12px', outline: 'none', width: '100%', boxSizing: 'border-box' },
  primaryBtn: { fontFamily: 'inherit', fontSize: '14px', fontWeight: '500', background: t.colors.primary, color: '#fff', border: 'none', borderRadius: t.radius.full, padding: '13px 24px', cursor: 'pointer' },
  promoteBtn: { fontFamily: 'inherit', fontSize: '12px', fontWeight: '500', background: '#7C5CBF', color: '#fff', border: 'none', borderRadius: t.radius.full, padding: '8px 16px', cursor: 'pointer' },
  editBtn: { fontFamily: 'inherit', fontSize: '12px', fontWeight: '500', background: '#D4874E', color: '#fff', border: 'none', borderRadius: t.radius.full, padding: '8px 16px', cursor: 'pointer' },
  cancelBtn: { fontFamily: 'inherit', fontSize: '12px', fontWeight: '500', background: '#8585A0', color: '#fff', border: 'none', borderRadius: t.radius.full, padding: '8px 16px', cursor: 'pointer' },
  deleteBtn: { fontFamily: 'inherit', fontSize: '12px', background: 'var(--color-danger-light)', color: 'var(--color-danger)', border: 'none', borderRadius: t.radius.full, padding: '8px 12px', cursor: 'pointer' },
}

const emptyEditForm = { eventName: '', clientName: '', eventType: '', audience: '', budget: '', headcount: '', goal: '', context: '' }

export default function EventBrainstorm({ businessSpaceId, session }) {
  const [concepts, setConcepts] = useState([])
  const [loadingConcepts, setLoadingConcepts] = useState(true)
  const [promoting, setPromoting] = useState(null)
  const [movingToContent, setMovingToContent] = useState(null)
  const [captureTitle, setCaptureTitle] = useState('')
  const [captureText, setCaptureText] = useState('')
  const [captureSaving, setCaptureSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState(emptyEditForm)
  const [editSaving, setEditSaving] = useState(false)

  async function fetchConcepts() {
    if (!businessSpaceId) return
    setLoadingConcepts(true)
    const { data } = await supabase
      .from('projects')
      .select('*')
      .eq('business_space_id', businessSpaceId)
      .eq('type', 'event')
      .eq('event_status', 'concept')
      .order('created_at', { ascending: false })
    if (data) setConcepts(data)
    setLoadingConcepts(false)
  }

  useEffect(() => { fetchConcepts() }, [businessSpaceId])

  async function handleCapture() {
    if (!captureText.trim() || !businessSpaceId) return
    setCaptureSaving(true)
    const title = captureTitle.trim() || captureText.slice(0, 80)
    await supabase.from('projects').insert({
      business_space_id: businessSpaceId,
      user_id: session.user.id,
      title,
      type: 'event',
      event_status: 'concept',
      description: captureText,
      concept_data: null,
    }).select()
    setCaptureTitle('')
    setCaptureText('')
    fetchConcepts()
    setCaptureSaving(false)
  }

  function openEdit(c) {
    if (editingId === c.id) {
      setEditingId(null)
      return
    }
    const brief = c.concept_data?.brief || {}
    setEditForm({
      eventName:  brief.eventName  || '',
      clientName: brief.clientName || '',
      eventType:  brief.eventType  || '',
      audience:   brief.audience   || '',
      budget:     brief.budget     || '',
      headcount:  brief.headcount  || '',
      goal:       brief.goal       || '',
      context:    brief.context    || c.description || c.title || '',
    })
    setEditingId(c.id)
  }

  async function handleSaveEdit(id) {
    setEditSaving(true)
    const title = editForm.eventName || editForm.goal || editForm.context.slice(0, 80) || 'Untitled Idea'
    await supabase.from('projects').update({
      title,
      description: editForm.context || editForm.goal || '',
      concept_data: { brief: { ...editForm, vibes: [] } },
    }).eq('id', id)
    setEditingId(null)
    fetchConcepts()
    setEditSaving(false)
  }

  async function handlePromote(id) {
    setPromoting(id)
    const c = concepts.find(x => x.id === id)
    const brief = c?.concept_data?.brief || {}
    const existing = c?.concept_data || {}

    // Map spark fields into the ConceptForm concept_data shape
    const productionLines = [
      brief.eventType && `Event type: ${brief.eventType}`,
      brief.budget && `Budget: ${brief.budget}`,
      brief.headcount && `Headcount: ${brief.headcount}`,
      brief.audience && `Audience: ${brief.audience}`,
    ].filter(Boolean)

    const concept_data = {
      coreConcept: existing.coreConcept || brief.context || c?.description || '',
      goals: existing.goals || brief.goal || '',
      aestheticKeywords: existing.aestheticKeywords?.length ? existing.aestheticKeywords : (brief.vibes || []),
      venueConsiderations: existing.venueConsiderations || '',
      productionNotes: existing.productionNotes || productionLines.join('\n'),
      vendorCategories: existing.vendorCategories?.length ? existing.vendorCategories : [],
      experienceDesign: existing.experienceDesign?.filter(m => m.moment).length
        ? existing.experienceDesign
        : [{ moment: '', description: '' }],
      successMetrics: existing.successMetrics?.filter(m => m.label).length
        ? existing.successMetrics
        : [{ label: '', value: '' }],
    }

    await supabase.from('projects').update({
      event_status: 'planning',
      type: 'project',
      status: 'planning',
      has_event_features: true,
      concept_data,
    }).eq('id', id)
    fetchConcepts()
    setPromoting(null)
  }

  async function handleMoveToContent(id) {
    setMovingToContent(id)
    const c = concepts.find(x => x.id === id)
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('content_calendar').insert({
      title: c.title,
      notes: c.description || null,
      status: 'idea',
      user_id: user.id,
      business_space_id: businessSpaceId,
    })
    await supabase.from('projects').delete().eq('id', id)
    fetchConcepts()
    setMovingToContent(null)
  }

  async function handleDeleteConcept(id) {
    if (!confirm('Delete this concept?')) return
    await supabase.from('projects').delete().eq('id', id)
    if (editingId === id) setEditingId(null)
    fetchConcepts()
  }

  return (
    <div style={{ padding: '32px', maxWidth: '860px' }}>

      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '24px' }}>
        <div style={{
          width: '44px', height: '44px', borderRadius: '14px', flexShrink: 0,
          background: 'linear-gradient(135deg, #D4874E 0%, #7C5CBF 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 14px rgba(212, 135, 78, 0.35)',
        }}>
          <Icon name="idea" size="md" style={{ color: '#fff' }} />
        </div>
        <div>
          <div style={{ fontSize: t.fontSizes.xs, fontWeight: '500', letterSpacing: '0.1em', textTransform: 'uppercase', color: t.colors.primary, marginBottom: '4px' }}>Creative Collective</div>
          <h2 style={{ fontSize: '22px', fontWeight: '800', color: t.colors.textPrimary, margin: '0 0 4px', fontFamily: t.fonts.heading, letterSpacing: '0.01em' }}>Spark ✨</h2>
          <p style={{ fontSize: '13px', color: t.colors.textTertiary, margin: 0, maxWidth: '480px', lineHeight: '1.5' }}>
            Your idea dump for events. Jot down anything — a napkin sketch of a concept, a link, a vibe — then come back and shape the good ones into real projects or content.
          </p>
        </div>
      </div>

      {/* Quick capture */}
      <div style={{ ...s.card, borderLeft: '3px solid #D4874E' }}>
        <div style={{ ...s.sectionLabel, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Icon name="idea" size="sm" style={{ color: '#D4874E' }} />
          Quick Capture
        </div>
        <p style={{ fontSize: '13px', color: t.colors.textTertiary, marginBottom: '12px', marginTop: '-4px' }}>
          Don't overthink it — jot down a random thought, link, reference, or half-baked idea before it disappears
        </p>
        <input
          style={{ ...s.input, marginBottom: '10px' }}
          placeholder="Title / working name (required to move to projects)"
          value={captureTitle}
          onChange={e => setCaptureTitle(e.target.value)}
        />
        <textarea
          style={{ ...s.input, borderRadius: t.radius.lg, minHeight: '80px', resize: 'vertical', lineHeight: '1.55' }}
          placeholder="e.g. 'rooftop art show meets street food market — think Soho House but free and chaotic' or paste a link..."
          value={captureText}
          onChange={e => setCaptureText(e.target.value)}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
          <button onClick={handleCapture} disabled={captureSaving || !captureText.trim()}
            style={{ ...s.primaryBtn, padding: '10px 20px', fontSize: '13px', opacity: captureSaving || !captureText.trim() ? 0.5 : 1 }}>
            {captureSaving ? 'Saving…' : 'Save Idea'}
          </button>
        </div>
      </div>

      {/* Saved ideas */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ marginBottom: '14px' }}>
          <div style={{ fontSize: '15px', fontWeight: '600', color: t.colors.textPrimary }}>Saved Ideas</div>
          <div style={{ fontSize: '12px', color: t.colors.textTertiary, marginTop: '2px' }}>
            Edit ideas to add structure, or move one into projects or content
          </div>
        </div>

        {loadingConcepts ? (
          <div style={{ fontSize: '13px', color: t.colors.textTertiary, padding: '24px 0' }}>Loading…</div>
        ) : concepts.length === 0 ? (
          <div style={{ ...s.card, textAlign: 'center', padding: '48px 32px' }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '50%', margin: '0 auto 14px',
              background: 'linear-gradient(135deg, rgba(212,135,78,0.15) 0%, rgba(124,92,191,0.15) 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="idea" size="md" style={{ color: '#D4874E' }} />
            </div>
            <div style={{ fontSize: '14px', fontWeight: '600', color: t.colors.textPrimary, marginBottom: '4px' }}>
              No sparks yet
            </div>
            <div style={{ fontSize: '13px', color: t.colors.textTertiary, maxWidth: '320px', margin: '0 auto' }}>
              Capture a thought above — even a messy one. You can shape it into something real later.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {concepts.map(c => {
              const isEditing = editingId === c.id
              return (
                <div key={c.id}>
                  {/* Card row */}
                  <div style={{
                    backgroundColor: t.colors.bgCard,
                    borderRadius: isEditing ? `${t.radius.card} ${t.radius.card} 0 0` : t.radius.card,
                    border: `0.5px solid ${t.colors.border}`,
                    borderLeft: '3px solid #D4874E',
                    padding: '18px 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    marginBottom: isEditing ? '0' : '10px',
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: t.colors.textPrimary, marginBottom: '3px' }}>{c.title}</div>
                      {c.description && c.description !== c.title && (
                        <div style={{ fontSize: '12px', color: t.colors.textTertiary, lineHeight: '1.5' }}>
                          {c.description.length > 120 ? c.description.slice(0, 120) + '…' : c.description}
                        </div>
                      )}
                      {c.concept_data?.brief?.eventType && (
                        <div style={{ fontSize: '11px', color: '#7C5CBF', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          {c.concept_data.brief.eventType}
                          {c.concept_data.brief.budget ? ` · ${c.concept_data.brief.budget}` : ''}
                        </div>
                      )}
                      <div style={{ fontSize: '11px', color: t.colors.textTertiary, marginTop: '4px' }}>
                        {new Date(c.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <button onClick={() => openEdit(c)}
                        style={{ ...s.editBtn, background: isEditing ? '#8585A0' : '#D4874E' }}>
                        {isEditing ? 'Cancel' : 'Edit'}
                      </button>
                      <button onClick={() => handlePromote(c.id)} disabled={promoting === c.id}
                        style={{ ...s.promoteBtn, opacity: promoting === c.id ? 0.6 : 1 }}>
                        {promoting === c.id ? 'Moving…' : 'Move to Projects →'}
                      </button>
                      <button onClick={() => handleMoveToContent(c.id)} disabled={movingToContent === c.id}
                        style={{ ...s.promoteBtn, background: '#3D8C6E', opacity: movingToContent === c.id ? 0.6 : 1 }}>
                        {movingToContent === c.id ? 'Moving…' : 'Move to Content →'}
                      </button>
                      <button onClick={() => handleDeleteConcept(c.id)} style={s.deleteBtn}>Delete</button>
                    </div>
                  </div>

                  {/* Inline edit form */}
                  {isEditing && (
                    <div style={{
                      backgroundColor: t.colors.bgHover,
                      border: `0.5px solid ${t.colors.border}`,
                      borderTop: 'none',
                      borderLeft: '3px solid #D4874E',
                      borderRadius: `0 0 ${t.radius.card} ${t.radius.card}`,
                      padding: '20px 24px 24px',
                      marginBottom: '10px',
                    }}>
                      <div style={{ ...s.sectionLabel, marginBottom: '16px' }}>
                        Add structure to this idea
                      </div>
                      <div className="m-grid-1" style={s.grid2}>
                        <div style={s.field}>
                          <label style={s.label}>Event name or working title</label>
                          <input style={s.input} placeholder="e.g. Gallery Opening Night"
                            value={editForm.eventName} onChange={e => setEditForm({ ...editForm, eventName: e.target.value })} />
                        </div>
                        <div style={s.field}>
                          <label style={s.label}>Client / brand</label>
                          <input style={s.input} placeholder="e.g. Wildflower Creative Co."
                            value={editForm.clientName} onChange={e => setEditForm({ ...editForm, clientName: e.target.value })} />
                        </div>
                        <div style={s.field}>
                          <label style={s.label}>Event type</label>
                          <select style={s.input} value={editForm.eventType} onChange={e => setEditForm({ ...editForm, eventType: e.target.value })}>
                            <option value="">Select a type…</option>
                            {EVENT_TYPES.map(v => <option key={v}>{v}</option>)}
                          </select>
                        </div>
                        <div style={s.field}>
                          <label style={s.label}>Audience</label>
                          <input style={s.input} placeholder="e.g. Gen Z creatives"
                            value={editForm.audience} onChange={e => setEditForm({ ...editForm, audience: e.target.value })} />
                        </div>
                        <div style={s.field}>
                          <label style={s.label}>Estimated budget</label>
                          <select style={s.input} value={editForm.budget} onChange={e => setEditForm({ ...editForm, budget: e.target.value })}>
                            <option value="">Select range…</option>
                            {BUDGETS.map(v => <option key={v}>{v}</option>)}
                          </select>
                        </div>
                        <div style={s.field}>
                          <label style={s.label}>Expected headcount</label>
                          <input style={s.input} placeholder="e.g. 50, 200–500"
                            value={editForm.headcount} onChange={e => setEditForm({ ...editForm, headcount: e.target.value })} />
                        </div>
                        <div style={{ ...s.field, gridColumn: 'span 2' }}>
                          <label style={s.label}>Brand or event goal</label>
                          <input style={s.input} placeholder="e.g. Drive awareness, generate press"
                            value={editForm.goal} onChange={e => setEditForm({ ...editForm, goal: e.target.value })} />
                        </div>
                        <div style={{ ...s.field, gridColumn: 'span 2' }}>
                          <label style={s.label}>Notes / original idea</label>
                          <textarea style={{ ...s.input, borderRadius: t.radius.lg, minHeight: '72px', resize: 'vertical', lineHeight: '1.55' }}
                            placeholder="Your original thought, links, references…"
                            value={editForm.context} onChange={e => setEditForm({ ...editForm, context: e.target.value })} />
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button onClick={() => setEditingId(null)} style={s.cancelBtn}>Cancel</button>
                        <button onClick={() => handleSaveEdit(c.id)} disabled={editSaving}
                          style={{ ...s.promoteBtn, opacity: editSaving ? 0.6 : 1 }}>
                          {editSaving ? 'Saving…' : 'Save'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

    </div>
  )
}
