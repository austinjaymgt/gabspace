-- Allow 'idea' as a team goal status.
ALTER TABLE public.team_goals DROP CONSTRAINT IF EXISTS team_goals_status_check;
ALTER TABLE public.team_goals ADD CONSTRAINT team_goals_status_check
  CHECK (status = ANY (ARRAY['idea'::text, 'on-track'::text, 'at-risk'::text, 'completed'::text, 'not-started'::text]));
