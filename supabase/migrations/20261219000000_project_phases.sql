-- Project phases: each business defines its own ordered list of phases
-- (e.g. Discovery → Design → Build → Launch) on its business profile, and
-- tasks inside a project can be mapped to one of them.
--
-- Phases are stored as a JSON array of strings on business_spaces; a task
-- keeps the phase name as plain text so renaming/removing a phase in
-- Settings never breaks or deletes tasks (they just fall back to
-- "No phase" in the project view).

ALTER TABLE public.business_spaces ADD COLUMN IF NOT EXISTS project_phases jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS phase text;

-- Same reasoning as update_business_identity: business_spaces has owner_id,
-- so writes go through a SECURITY DEFINER function rather than an UPDATE
-- policy that would also expose that column.
CREATE OR REPLACE FUNCTION public.set_business_project_phases(target_business_space_id uuid, new_phases jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  p jsonb;
BEGIN
  IF NOT public.can_manage_business(auth.uid(), target_business_space_id) THEN
    RAISE EXCEPTION 'Not authorized to update this business';
  END IF;

  IF new_phases IS NULL OR jsonb_typeof(new_phases) <> 'array' THEN
    RAISE EXCEPTION 'Phases must be a JSON array';
  END IF;

  IF jsonb_array_length(new_phases) > 30 THEN
    RAISE EXCEPTION 'Too many phases (max 30)';
  END IF;

  FOR p IN SELECT * FROM jsonb_array_elements(new_phases) LOOP
    IF jsonb_typeof(p) <> 'string' OR length(trim(p #>> '{}')) = 0 OR length(p #>> '{}') > 60 THEN
      RAISE EXCEPTION 'Each phase must be a non-empty name of at most 60 characters';
    END IF;
  END LOOP;

  UPDATE business_spaces
  SET project_phases = new_phases
  WHERE id = target_business_space_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.set_business_project_phases(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_business_project_phases(uuid, jsonb) TO authenticated;
