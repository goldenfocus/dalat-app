-- Event managers can add an operational co-host using their exact account identifier.
BEGIN;
CREATE FUNCTION public.arrival_add_event_cohost(p_event_id uuid,p_actor_id uuid,p_identifier text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE identifier text := btrim(coalesce(p_identifier,''));
        targets uuid[];
BEGIN
 IF NOT coalesce((arrival_access(p_event_id,p_actor_id)->>'canManage')::boolean,false) THEN
  RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM events WHERE id=p_event_id AND status='published' AND arrival_enabled
  AND (tribe_id IS NULL OR tribe_visibility='public')) THEN
  RAISE EXCEPTION 'event_not_found' USING ERRCODE='22023';
 END IF;
 IF left(identifier,1)='@' THEN identifier:=substr(identifier,2); END IF;
 IF char_length(identifier) NOT BETWEEN 1 AND 254 THEN
  RAISE EXCEPTION 'invalid_identifier' USING ERRCODE='22023';
 END IF;
 IF position('@' in identifier)>0 THEN
  SELECT array_agg(p.id) INTO targets FROM auth.users u JOIN profiles p ON p.id=u.id
  WHERE lower(u.email)=lower(identifier) AND NOT coalesce(p.is_ghost,false);
 ELSE
  SELECT array_agg(p.id) INTO targets FROM profiles p
  WHERE lower(p.username)=lower(identifier) AND NOT coalesce(p.is_ghost,false);
 END IF;
 IF coalesce(cardinality(targets),0)<>1 THEN
  RAISE EXCEPTION 'user_not_found' USING ERRCODE='22023';
 END IF;
 INSERT INTO event_staff(event_id,user_id,role) VALUES(p_event_id,targets[1],'orders')
 ON CONFLICT(event_id,user_id) DO UPDATE SET role=excluded.role WHERE event_staff.role='welcome';
 RETURN jsonb_build_object('ok',true);
END;
$$;
REVOKE ALL ON FUNCTION public.arrival_add_event_cohost(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.arrival_add_event_cohost(uuid,uuid,text) TO service_role;
COMMIT;
