import { supabase } from '../supabaseClient'
import { computeDisplayStatus } from './invoiceStatus'

const DAY_MS = 86400000
const DEFAULT_WINDOW_DAYS = 3
const ITEM_CAP = 10

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function parseDateOnly(s) {
  return new Date(s + 'T00:00:00')
}

// Overdue first, then due today, then due within the window.
function rankForDiff(daysDiff) {
  if (daysDiff < 0) return 0
  if (daysDiff === 0) return 1
  return 2
}

// Pulls the prioritized items (overdue invoices, upcoming projects and
// milestones, networking events, content due dates, goals, and a per-business
// count of upcoming tasks) and shapes them into the flat item format Orbi's
// prompt expects. `businesses` can be every
// business the caller is staff on - membership RLS on these tables
// (20260926020000 / 20260926030000) lets the reads span them all, with
// invoices only coming back where they're an owner or co-owner. Tasks
// come through as one summary line per business ("5 upcoming tasks in
// MADeasy") rather than one alert each, so they don't crowd out the
// less-visible stuff (projects wrapping up, events coming up, content due).
export async function fetchOrbiItems(businesses, windowDays = DEFAULT_WINDOW_DAYS) {
  if (!businesses?.length) return []

  const businessIds = businesses.map(b => b.id)
  const nameById = Object.fromEntries(businesses.map(b => [b.id, b.name]))

  const today0 = startOfToday()
  const windowEnd = new Date(today0.getTime() + windowDays * DAY_MS)

  const todayStr = toDateStr(today0)
  const windowEndStr = toDateStr(windowEnd)

  const [invoicesRes, eventsRes, businessEventsRes, projectsRes, contentRes, goalsRes, milestonesRes, tasksRes] = await Promise.all([
    supabase.from('invoices').select('id, invoice_number, total_amount, amount_paid, due_date, status, business_space_id, clients(name)').in('business_space_id', businessIds),
    supabase.from('events').select('id, name, event_date, business_space_id').in('business_space_id', businessIds),
    supabase.from('business_events').select('id, name, date, business_space_id').in('business_space_id', businessIds).neq('status', 'completed'),
    supabase.from('projects').select('id, title, end_date, business_space_id').in('business_space_id', businessIds).eq('type', 'project').in('status', ['planning', 'active', 'on-hold']),
    supabase.from('content_calendar').select('id, title, scheduled_date, platform, business_space_id').in('business_space_id', businessIds).neq('status', 'published'),
    supabase.from('team_goals').select('id, title, due_date, business_space_id').in('business_space_id', businessIds).neq('status', 'completed'),
    supabase.from('project_milestones').select('id, title, target_date, business_space_id, project_id, projects(title, status)').in('business_space_id', businessIds).neq('status', 'done').not('target_date', 'is', null).lte('target_date', windowEndStr),
    supabase.from('tasks').select('id, business_space_id').in('business_space_id', businessIds).neq('status', 'done').gte('due_date', todayStr).lte('due_date', windowEndStr),
  ])

  const items = []

  for (const invoice of invoicesRes.data || []) {
    if (computeDisplayStatus(invoice) !== 'overdue') continue
    const due = invoice.due_date ? parseDateOnly(invoice.due_date) : null
    const daysDiff = due ? Math.round((due - today0) / DAY_MS) : null
    const amountDue = parseFloat(invoice.total_amount || 0) - parseFloat(invoice.amount_paid || 0)
    items.push({
      source_id: `invoice:${invoice.id}`,
      type: 'invoice',
      rank: 0,
      facts: {
        name: invoice.clients?.name || `Invoice ${invoice.invoice_number}`,
        invoice_number: invoice.invoice_number,
        amount_due: amountDue,
        due_date: invoice.due_date,
        days_diff: daysDiff,
        business_name: nameById[invoice.business_space_id],
      },
      action: { label: 'View invoice', handler: 'income', target_id: invoice.id, business_space_id: invoice.business_space_id },
    })
  }

  const upcomingEvents = [
    ...(eventsRes.data || []).map(e => ({ id: e.id, name: e.name, date: e.event_date, handler: 'events', business_space_id: e.business_space_id })),
    ...(businessEventsRes.data || []).map(e => ({ id: e.id, name: e.name, date: e.date, handler: 'business-events', business_space_id: e.business_space_id })),
  ]
  for (const event of upcomingEvents) {
    if (!event.date) continue
    const due = parseDateOnly(event.date)
    if (due < today0 || due > windowEnd) continue
    const daysDiff = Math.round((due - today0) / DAY_MS)
    items.push({
      source_id: `${event.handler}:${event.id}`,
      type: 'event',
      rank: rankForDiff(daysDiff),
      facts: { name: event.name, date: event.date, days_diff: daysDiff, business_name: nameById[event.business_space_id] },
      action: { label: 'View event', handler: event.handler, target_id: event.id, business_space_id: event.business_space_id },
    })
  }

  for (const project of projectsRes.data || []) {
    if (!project.end_date) continue
    const due = parseDateOnly(project.end_date)
    if (due > windowEnd) continue
    const daysDiff = Math.round((due - today0) / DAY_MS)
    items.push({
      source_id: `project:${project.id}`,
      type: 'project',
      rank: rankForDiff(daysDiff),
      facts: { name: project.title, end_date: project.end_date, days_diff: daysDiff, business_name: nameById[project.business_space_id] },
      action: { label: 'View project', handler: 'projects', target_id: project.id, business_space_id: project.business_space_id },
    })
  }

  for (const content of contentRes.data || []) {
    if (!content.scheduled_date) continue
    const due = parseDateOnly(content.scheduled_date)
    if (due < today0 || due > windowEnd) continue
    const daysDiff = Math.round((due - today0) / DAY_MS)
    items.push({
      source_id: `content:${content.id}`,
      type: 'content',
      rank: rankForDiff(daysDiff),
      facts: { name: content.title, platform: content.platform, scheduled_date: content.scheduled_date, days_diff: daysDiff, business_name: nameById[content.business_space_id] },
      action: { label: 'View content', handler: 'campaign-tracking', target_id: content.id, business_space_id: content.business_space_id },
    })
  }

  for (const goal of goalsRes.data || []) {
    if (!goal.due_date) continue
    const due = parseDateOnly(goal.due_date)
    if (due > windowEnd) continue
    const daysDiff = Math.round((due - today0) / DAY_MS)
    items.push({
      source_id: `goal:${goal.id}`,
      type: 'goal',
      rank: rankForDiff(daysDiff),
      facts: { name: goal.title, due_date: goal.due_date, days_diff: daysDiff, business_name: nameById[goal.business_space_id] },
      action: { label: 'View goal', handler: 'team-goals', target_id: goal.id, business_space_id: goal.business_space_id },
    })
  }

  for (const milestone of milestonesRes.data || []) {
    // Milestones on a finished or cancelled project aren't worth a nudge.
    if (['completed', 'cancelled'].includes(milestone.projects?.status)) continue
    const due = parseDateOnly(milestone.target_date)
    const daysDiff = Math.round((due - today0) / DAY_MS)
    items.push({
      source_id: `milestone:${milestone.id}`,
      type: 'milestone',
      rank: rankForDiff(daysDiff),
      facts: { name: milestone.title, project_name: milestone.projects?.title, target_date: milestone.target_date, days_diff: daysDiff, business_name: nameById[milestone.business_space_id] },
      action: { label: 'View project', handler: 'projects', target_id: milestone.project_id, business_space_id: milestone.business_space_id },
    })
  }

  const taskCounts = {}
  for (const task of tasksRes.data || []) taskCounts[task.business_space_id] = (taskCounts[task.business_space_id] || 0) + 1
  for (const [businessId, count] of Object.entries(taskCounts)) {
    items.push({
      source_id: `tasks:${businessId}`,
      type: 'task_summary',
      rank: 2,
      // No days_diff: a summary line is never highlighted as urgent.
      facts: { upcoming_task_count: count, window_days: windowDays, business_name: nameById[businessId] },
      action: { label: 'View tasks', handler: 'tasks', target_id: null, business_space_id: businessId },
    })
  }

  items.sort((a, b) => a.rank - b.rank)
  return items.slice(0, ITEM_CAP)
}
