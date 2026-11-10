-- gabspace is free: no checkout, no plan caps, no paid-membership gate.
--
--   1. Nobody needs checkout — existing flags cleared, new signups default
--      to false (handle_new_user + enforce_plan_immutable updated to match).
--   2. create_business_space no longer caps by plan.
--   3. Every owner is "in good standing", so all owners/co-owners can post
--      and respond on the Community board.
--
-- The plan/subscriptions columns and tables stay in place (unused) so a
-- sponsor/supporter tier can be layered on later without a data migration.

-- 1. No checkout ----------------------------------------------------------

ALTER TABLE public.user_settings ALTER COLUMN requires_checkout SET DEFAULT false;

DO $$
BEGIN
  PERFORM set_config('gabspace.system_write', 'true', true);
  UPDATE public.user_settings SET requires_checkout = false WHERE requires_checkout;
END $$;

CREATE OR REPLACE FUNCTION public.enforce_plan_immutable()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.role() = 'service_role' OR current_setting('gabspace.system_write', true) = 'true' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND (
    NEW.plan IS DISTINCT FROM OLD.plan
    OR NEW.is_founder IS DISTINCT FROM OLD.is_founder
    OR NEW.requires_checkout IS DISTINCT FROM OLD.requires_checkout
  ) THEN
    IF NOT public.is_platform_admin() THEN
      RAISE EXCEPTION 'Only a platform admin can change plan, founder status, or checkout requirement';
    END IF;
  ELSIF TG_OP = 'INSERT' AND (
    NEW.plan IS DISTINCT FROM 'business'
    OR NEW.is_founder IS DISTINCT FROM false
    OR NEW.requires_checkout IS DISTINCT FROM false
  ) THEN
    IF NOT public.is_platform_admin() THEN
      RAISE EXCEPTION 'Only a platform admin can set a non-default plan, founder status, or checkout requirement';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  new_business_space_id uuid;
  ws_name text;
  pending_invite record;
  full_name_val text;
  first_name_val text;
BEGIN
  PERFORM set_config('gabspace.system_write', 'true', true);

  full_name_val := NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), '');
  first_name_val := NULLIF(SPLIT_PART(COALESCE(full_name_val, ''), ' ', 1), '');

  SELECT * INTO pending_invite
  FROM public.invites
  WHERE email = NEW.email AND accepted = false
  ORDER BY created_at ASC
  LIMIT 1;

  IF pending_invite.id IS NOT NULL THEN
    INSERT INTO public.user_profiles (user_id, business_space_id, role, display_name, invited_by)
    VALUES (NEW.id, pending_invite.business_space_id, pending_invite.role, full_name_val, pending_invite.invited_by);

    INSERT INTO public.business_space_members (business_space_id, user_id, role, display_name)
    VALUES (pending_invite.business_space_id, NEW.id, pending_invite.role, full_name_val);

    UPDATE public.invites SET accepted = true WHERE id = pending_invite.id;
  ELSE
    ws_name := COALESCE(
      NULLIF(TRIM(NEW.raw_user_meta_data->>'workspace_name'), ''),
      NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), '') || '''s Workspace',
      'My Workspace'
    );

    INSERT INTO public.business_spaces (id, name, owner_id)
    VALUES (gen_random_uuid(), ws_name, NEW.id)
    RETURNING id INTO new_business_space_id;

    INSERT INTO public.user_profiles (user_id, business_space_id, role, display_name)
    VALUES (NEW.id, new_business_space_id, 'owner', full_name_val);

    INSERT INTO public.business_space_members (business_space_id, user_id, role, display_name)
    VALUES (new_business_space_id, NEW.id, 'owner', full_name_val);
  END IF;

  INSERT INTO public.user_settings (user_id, onboarding_completed, first_name, requires_checkout)
  VALUES (NEW.id, false, first_name_val, false);

  RETURN NEW;
END;
$function$;

-- 2. No business-space cap ------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_business_space(business_name text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  new_business_space_id uuid;
  clean_name text;
BEGIN
  clean_name := NULLIF(TRIM(business_name), '');
  IF clean_name IS NULL THEN
    RAISE EXCEPTION 'Business name is required';
  END IF;

  INSERT INTO public.business_spaces (id, name, owner_id)
  VALUES (gen_random_uuid(), clean_name, auth.uid())
  RETURNING id INTO new_business_space_id;

  INSERT INTO public.business_space_members (business_space_id, user_id, role)
  VALUES (new_business_space_id, auth.uid(), 'owner');

  RETURN new_business_space_id;
END;
$function$;

-- 3. Everyone can post on the Community board -----------------------------

CREATE OR REPLACE FUNCTION public.owner_in_good_standing(owner uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN owner IS NOT NULL;
END;
$function$;
