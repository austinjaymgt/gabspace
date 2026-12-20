import { theme as t } from '../../theme'
import { ProjectIconBadge } from '../ProjectIcon'

function parseLocal(dateStr) {
  return new Date(String(dateStr).slice(0, 10) + 'T00:00:00')
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return parseLocal(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatDateRange(start, end) {
  if (!start) return '—'
  if (!end || String(end).slice(0, 10) === String(start).slice(0, 10)) return formatDate(start)
  const startShort = parseLocal(start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return `${startShort} → ${formatDate(end)}`
}

export default function EventHero({ data, statusColor, statusSlot }) {
  const es = statusColor || { bg: t.colors.primaryLight, color: t.colors.primary }

  // Support both event_date (migrated events) and start_date (projects)
  const dateField = data.event_date || data.start_date
  const endField = data.end_date
  const multiDay = endField && String(endField).slice(0, 10) !== String(dateField || '').slice(0, 10)

  const metaItems = [
    dateField && { icon: '📅', label: multiDay ? 'Dates' : 'Date', value: formatDateRange(dateField, endField) },
    data.venue    && { icon: '📍', label: 'Venue',   value: data.venue },
    data.headcount && { icon: '👥', label: 'Guests',  value: `${parseInt(data.headcount).toLocaleString()}` },
    !data.venue && data.project_type && { icon: '🏷️', label: 'Type', value: data.project_type },
    data.budget   && { icon: '💰', label: 'Budget',  value: `$${parseFloat(data.budget).toLocaleString()}` },
  ].filter(Boolean)

  return (
    <div style={{ backgroundColor: t.colors.nav, borderRadius: '16px', padding: '32px', marginBottom: '20px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', width: '240px', height: '240px', borderRadius: '50%', background: es.color, opacity: 0.1, top: '-60px', right: '-60px' }} />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: metaItems.length ? '20px' : '0' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', minWidth: 0 }}>
            <ProjectIconBadge icon={data.icon} size={48} dark />

            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#fff', margin: '0 0 6px', fontFamily: t.fonts.heading, letterSpacing: '-0.3px' }}>{data.title}</h1>
              {data.clients?.name && (
                <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)', margin: 0 }}>
                  {data.clients.name}{data.clients.company ? ` · ${data.clients.company}` : ''}
                </p>
              )}
            </div>
          </div>
          {statusSlot || (
            <div style={{ padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', backgroundColor: es.bg, color: es.color, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
              {(data.status || '').replace(/_/g, ' ').replace(/-/g, ' ')}
            </div>
          )}
        </div>
        {metaItems.length > 0 && (
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {metaItems.map(item => (
              <div key={item.label} style={{ backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: '10px', padding: '10px 16px' }}>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '3px' }}>
                  {item.icon} {item.label}
                </div>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#fff' }}>{item.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
