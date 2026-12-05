-- Separate profile access status from activity/presence metrics.
-- Only the primary Grayxon administrator may change public.profiles.active.

CREATE OR REPLACE FUNCTION public.gx_guard_profile_active_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_actor uuid := auth.uid();
BEGIN
  IF NEW.active IS DISTINCT FROM OLD.active THEN
    IF v_actor IS DISTINCT FROM 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
       OR NEW.id = v_actor
       OR NOT EXISTS (
         SELECT 1
         FROM public.profiles AS actor
         WHERE actor.id = v_actor
           AND actor.role = 'admin'
           AND actor.active IS TRUE
       )
    THEN
      RAISE EXCEPTION 'Solo el administrador principal puede cambiar el estado de acceso de los perfiles.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.gx_guard_profile_active_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS gx_guard_profile_active_change ON public.profiles;

CREATE TRIGGER gx_guard_profile_active_change
BEFORE UPDATE OF active ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.gx_guard_profile_active_change();

COMMENT ON FUNCTION public.gx_guard_profile_active_change()
IS 'Blocks profile active-status changes unless initiated by the primary Grayxon administrator account.';
