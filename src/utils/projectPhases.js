import { supabase } from '../supabaseClient'

// Project phases are defined once per business (Settings → Project phases)
// and tasks inside any project can be mapped to one of them.

export async function loadProjectPhases(businessSpaceId) {
  if (!businessSpaceId) return []
  const { data } = await supabase
    .from('business_spaces')
    .select('project_phases')
    .eq('id', businessSpaceId)
    .maybeSingle()
  return Array.isArray(data?.project_phases) ? data.project_phases : []
}

export function saveProjectPhases(businessSpaceId, phases) {
  return supabase.rpc('set_business_project_phases', {
    target_business_space_id: businessSpaceId,
    new_phases: phases,
  })
}
