import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { theme as t } from '../theme'
import Modal from './Modal'

const EMPTY = { title: '', project_id: '', status: 'todo', start_date: '', due_date: '', assigned_to: '', phase: '' }

function toForm(task, defaults) {
  if (!task) return { ...EMPTY, ...defaults }
  return {
    title: task.title || '',
    project_id: task.project_id || '',
    status: task.status || 'todo',
    start_date: task.start_date ? task.start_date.slice(0, 10) : '',
    due_date: task.due_date ? task.due_date.slice(0, 10) : '',
    assigned_to: task.assigned_to || '',
    phase: task.phase || '',
  }
}

// Shared create/edit task form, used by the Tasks page and inside a project.
// - projects: pass a list to show the Project picker (omit inside a project)
// - phases: the business's project phases; the Phase picker shows when a
//   project is set and the business has phases defined
export default function TaskFormModal({ isOpen, onClose, task, defaults, businessSpaceId, projects, phases = [], onSaved }) {
  const [form, setForm] = useState(() => toForm(task, defaults))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setForm(toForm(task, defaults))
      setError(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, task?.id])

  // A task's saved phase may have since been removed in Settings — keep it
  // selectable so editing the task doesn't silently drop it.
  const phaseOptions = form.phase && !phases.includes(form.phase) ? [...phases, form.phase] : phases
  const showPhase = !!form.project_id && phaseOptions.length > 0

  async function handleSave() {
    if (!businessSpaceId) {
      setError('Workspace not loaded yet. Please try again.')
      return
    }
    setSaving(true)
    setError(null)
    const payload = {
      title: form.title,
      business_space_id: businessSpaceId,
      project_id: form.project_id || null,
      status: form.status,
      start_date: form.start_date || null,
      due_date: form.due_date || null,
      assigned_to: form.assigned_to || null,
      phase: form.project_id ? (form.phase || null) : null,
    }
    const { data, error } = task
      ? await supabase.from('tasks').update(payload).eq('id', task.id).select().single()
      : await supabase.from('tasks').insert(payload).select().single()
    setSaving(false)
    if (error) { setError(error.message); return }
    onSaved?.(data, !task)
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={task ? 'Edit task' : 'New task'} size="lg">
      <div>
        {error && <div style={styles.error}>{error}</div>}
        <div className="m-grid-1" style={styles.formGrid}>
          <div style={{ ...styles.field, gridColumn: 'span 2' }}>
            <label style={styles.label}>Task title *</label>
            <input
              style={styles.input}
              placeholder="e.g. Send client proofs"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              autoFocus
            />
          </div>
          {projects && (
            <div style={styles.field}>
              <label style={styles.label}>Project</label>
              <select style={styles.input} value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })}>
                <option value="">No project</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
          )}
          {showPhase && (
            <div style={styles.field}>
              <label style={styles.label}>Phase</label>
              <select style={styles.input} value={form.phase} onChange={e => setForm({ ...form, phase: e.target.value })}>
                <option value="">No phase</option>
                {phaseOptions.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          )}
          <div style={styles.field}>
            <label style={styles.label}>Status</label>
            <select style={styles.input} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="todo">To do</option>
              <option value="in-progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Start date</label>
            <input style={styles.input} type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Due date</label>
            <input style={styles.input} type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
          </div>
          <div style={{ ...styles.field, gridColumn: 'span 2' }}>
            <label style={styles.label}>Assigned to</label>
            <input style={styles.input} placeholder="Name or email" value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })} />
          </div>
        </div>
        <div style={styles.formActions}>
          <button onClick={onClose} style={styles.cancelBtn}>Cancel</button>
          <button onClick={handleSave} style={styles.saveBtn} disabled={saving || !form.title.trim()}>
            {saving ? 'Saving...' : task ? 'Save changes' : 'Save task'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

const styles = {
  formGrid: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '16px', marginBottom: '20px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: t.fontSizes.sm, fontWeight: '500', color: t.colors.textSecondary },
  input: { padding: '9px 12px', borderRadius: t.radius.full, border: `1px solid ${t.colors.border}`, fontSize: t.fontSizes.base, color: t.colors.textPrimary, outline: 'none', backgroundColor: t.colors.bgCard, fontFamily: t.fonts.sans },
  formActions: { display: 'flex', gap: '10px', justifyContent: 'flex-end' },
  cancelBtn: { padding: '9px 16px', borderRadius: t.radius.full, border: `1px solid ${t.colors.border}`, backgroundColor: t.colors.bgCard, color: t.colors.textSecondary, fontSize: t.fontSizes.base, cursor: 'pointer', fontFamily: t.fonts.sans },
  saveBtn: { padding: '9px 16px', borderRadius: t.radius.full, border: 'none', backgroundColor: t.colors.primary, color: '#fff', fontSize: t.fontSizes.base, fontWeight: '600', cursor: 'pointer', fontFamily: t.fonts.sans },
  error: { padding: '10px 14px', borderRadius: t.radius.md, backgroundColor: t.colors.dangerLight, color: t.colors.danger, fontSize: t.fontSizes.base, marginBottom: '16px' },
}
