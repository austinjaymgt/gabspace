import { useState, useEffect } from 'react'
import { theme as t } from '../theme'
import { loadProjectPhases, saveProjectPhases } from '../utils/projectPhases'

// Business-level list of project phases (Settings → Project phases). Tasks
// inside any of this business's projects can be mapped to one of these.
export default function ProjectPhasesSettings({ businessSpaceId }) {
  const [phases, setPhases] = useState([])
  const [newPhase, setNewPhase] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!businessSpaceId) return
    let cancelled = false
    loadProjectPhases(businessSpaceId).then(p => { if (!cancelled) { setPhases(p); setLoaded(true) } })
    return () => { cancelled = true }
  }, [businessSpaceId])

  async function persist(next) {
    const previous = phases
    setPhases(next)
    setError(null)
    const { error } = await saveProjectPhases(businessSpaceId, next)
    if (error) {
      setPhases(previous)
      setError(error.message || "Couldn't save phases — try again.")
    }
  }

  function addPhase() {
    const name = newPhase.trim()
    if (!name) return
    if (phases.some(p => p.toLowerCase() === name.toLowerCase())) {
      setError('That phase already exists.')
      return
    }
    setNewPhase('')
    persist([...phases, name])
  }

  function move(index, dir) {
    const next = [...phases]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    persist(next)
  }

  function rename(index, value) {
    const name = value.trim()
    if (!name || name === phases[index]) return
    if (phases.some((p, i) => i !== index && p.toLowerCase() === name.toLowerCase())) {
      setError('That phase already exists.')
      return
    }
    persist(phases.map((p, i) => (i === index ? name : p)))
  }

  return (
    <div style={{ padding: '8px 24px 24px' }}>
      <p style={{ fontSize: t.fontSizes.sm, color: t.colors.textTertiary, margin: '0 0 14px' }}>
        Define the phases your projects move through, in order. Tasks inside a project can then be mapped to a phase.
        Renaming a phase here doesn't update tasks already mapped to the old name.
      </p>
      {loaded && phases.length === 0 && (
        <div style={{ fontSize: t.fontSizes.sm, color: t.colors.textTertiary, marginBottom: '12px' }}>No phases yet — e.g. Discovery, Design, Build, Launch.</div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
        {phases.map((phase, i) => (
          <div key={`${phase}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '22px', fontSize: t.fontSizes.sm, color: t.colors.textTertiary, textAlign: 'right' }}>{i + 1}.</span>
            <input
              defaultValue={phase}
              onBlur={e => rename(i, e.target.value)}
              onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
              maxLength={60}
              style={{ ...styles.input, flex: 1 }}
              aria-label={`Phase ${i + 1} name`}
            />
            <button onClick={() => move(i, -1)} disabled={i === 0} style={styles.iconBtn} title="Move up">↑</button>
            <button onClick={() => move(i, 1)} disabled={i === phases.length - 1} style={styles.iconBtn} title="Move down">↓</button>
            <button onClick={() => persist(phases.filter((_, j) => j !== i))} style={styles.iconBtn} title="Remove phase">✕</button>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '8px' }}>
        <input
          value={newPhase}
          onChange={e => setNewPhase(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addPhase()}
          placeholder="Add a phase..."
          maxLength={60}
          style={{ ...styles.input, flex: 1 }}
        />
        <button onClick={addPhase} disabled={!newPhase.trim()} style={styles.addBtn}>Add</button>
      </div>
      {error && <div style={{ marginTop: '10px', fontSize: t.fontSizes.sm, color: t.colors.danger }}>{error}</div>}
    </div>
  )
}

const styles = {
  input: { padding: '8px 12px', borderRadius: t.radius.full, border: `1px solid ${t.colors.border}`, fontSize: t.fontSizes.base, color: t.colors.textPrimary, outline: 'none', backgroundColor: t.colors.bgCard, fontFamily: t.fonts.sans },
  iconBtn: { width: '30px', height: '30px', borderRadius: t.radius.full, border: `1px solid ${t.colors.borderLight}`, backgroundColor: t.colors.bgCard, color: t.colors.textSecondary, cursor: 'pointer', fontSize: '13px', flexShrink: 0 },
  addBtn: { padding: '8px 16px', borderRadius: t.radius.full, border: 'none', backgroundColor: t.colors.primary, color: '#fff', fontSize: t.fontSizes.base, fontWeight: '600', cursor: 'pointer', fontFamily: t.fonts.sans },
}
