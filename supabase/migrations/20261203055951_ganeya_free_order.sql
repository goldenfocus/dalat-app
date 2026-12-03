BEGIN;

-- A manually reconciled sushi credit is independent of the once-per-guest drink redemption.
ALTER TABLE public.event_preorders ADD COLUMN ganeya_sushi_credit_vnd integer NOT NULL DEFAULT 0;
ALTER TABLE public.event_preorders ADD CONSTRAINT valid_ganeya_sushi_credit CHECK (
  ganeya_sushi_credit_vnd IN (0, 50000)
  AND (ganeya_sushi_credit_vnd = 0 OR event_id = 'f7b2673c-2d8d-46d6-9334-7e181e02a503'::uuid)
  AND ganeya_sushi_credit_vnd + sponsored_vnd <= total_vnd
);
ALTER TABLE public.event_preorders ALTER COLUMN guest_due_vnd SET EXPRESSION AS
  (total_vnd - sponsored_vnd - ganeya_sushi_credit_vnd);
CREATE UNIQUE INDEX one_ganeya_sushi_credit_per_guest ON public.event_preorders (event_id,user_id)
  WHERE ganeya_sushi_credit_vnd > 0 AND status <> 'cancelled';

CREATE FUNCTION public.ganeya_edit_reserved_drink(p_event_id uuid,p_actor_id uuid,p_request_id uuid,p_item_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  o event_preorders%ROWTYPE; old_line event_preorder_items%ROWTYPE;
  new_line event_preorder_items%ROWTYPE; drink venue_menu_items%ROWTYPE;
  previous event_arrival_requests%ROWTYPE; receipt jsonb;
  identity text:=p_actor_id::text||':ganeya-drink';
  payload_hash text:=md5(p_item_id::text);
BEGIN
  IF p_event_id IS DISTINCT FROM 'f7b2673c-2d8d-46d6-9334-7e181e02a503'::uuid
     OR p_actor_id IS NULL OR p_request_id IS NULL OR p_item_id IS NULL
  THEN RAISE EXCEPTION 'invalid_items' USING ERRCODE='22023'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_event_id::text||p_request_id::text,0));
  SELECT * INTO previous FROM event_arrival_requests WHERE event_id=p_event_id AND request_id=p_request_id;
  IF FOUND THEN
    IF previous.identity_key<>identity OR previous.payload_hash<>payload_hash
    THEN RAISE EXCEPTION 'request_conflict' USING ERRCODE='40001'; END IF;
    RETURN previous.receipt;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_event_id::text||p_actor_id::text,1));
  IF NOT EXISTS (SELECT FROM rsvps WHERE event_id=p_event_id AND user_id=p_actor_id AND status='going')
  THEN RAISE EXCEPTION 'rsvp_not_found' USING ERRCODE='22023'; END IF;

  SELECT i.* INTO drink FROM event_drink_sponsors c
  JOIN events e ON e.id=c.event_id
  JOIN event_sponsored_drinks d ON d.event_id=c.event_id
  JOIN venue_menu_items i ON i.id=d.menu_item_id AND i.venue_id=e.venue_id
  JOIN venue_menu_sections s ON s.id=i.section_id
  WHERE c.event_id=p_event_id AND c.ends_at>=now() AND e.status='published' AND e.arrival_enabled
    AND i.id=p_item_id AND i.price_vnd BETWEEN 1 AND 50000 AND i.is_available AND NOT i.is_sold_out
    AND s.is_visible AND jsonb_array_length(i.option_groups)=0
    AND s.slug IN ('ganeya-juices','ganeya-smoothies','ganeya-soft-drinks-beer')
  FOR SHARE OF i,s;
  IF NOT FOUND THEN RAISE EXCEPTION 'item_unavailable' USING ERRCODE='22023'; END IF;

  SELECT p.* INTO o FROM event_preorders p JOIN event_drink_redemptions d ON d.order_id=p.id
  WHERE d.event_id=p_event_id AND d.user_id=p_actor_id AND p.event_id=p_event_id AND p.user_id=p_actor_id
  FOR UPDATE OF p;
  IF NOT FOUND OR o.paid_at IS NOT NULL OR o.status<>'pending' OR o.sponsor_status NOT IN ('reserved','owed')
  THEN RAISE EXCEPTION 'status_conflict' USING ERRCODE='40001'; END IF;
  IF o.sponsor_item_id<>drink.id THEN
    SELECT * INTO old_line FROM event_preorder_items
    WHERE preorder_id=o.id AND menu_item_id=o.sponsor_item_id AND unit_price_vnd=o.sponsored_vnd
      AND selected_options='{}'::jsonb
    ORDER BY id LIMIT 1 FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'invalid_sponsor_item' USING ERRCODE='22023'; END IF;
    SELECT * INTO new_line FROM event_preorder_items
    WHERE preorder_id=o.id AND menu_item_id=drink.id AND unit_price_vnd=drink.price_vnd
      AND selected_options='{}'::jsonb
    ORDER BY id LIMIT 1 FOR UPDATE;
    IF new_line.qty>=20 THEN RAISE EXCEPTION 'invalid_items' USING ERRCODE='22023'; END IF;

    IF old_line.qty=1 THEN DELETE FROM event_preorder_items WHERE id=old_line.id;
    ELSE UPDATE event_preorder_items SET qty=qty-1 WHERE id=old_line.id; END IF;
    IF new_line.id IS NULL THEN
      INSERT INTO event_preorder_items(preorder_id,menu_item_id,name_snapshot,unit_price_vnd,qty)
      VALUES(o.id,drink.id,drink.name,drink.price_vnd,1);
    ELSE UPDATE event_preorder_items SET qty=qty+1 WHERE id=new_line.id; END IF;
    UPDATE event_preorders SET total_vnd=total_vnd-sponsored_vnd+drink.price_vnd,
      sponsored_vnd=drink.price_vnd,sponsor_item_id=drink.id WHERE id=o.id;
  END IF;

  SELECT jsonb_build_object('order',to_jsonb(p)||jsonb_build_object('items',
    (SELECT jsonb_agg(to_jsonb(i)) FROM event_preorder_items i WHERE i.preorder_id=p.id)))
    INTO receipt FROM event_preorders p WHERE p.id=o.id;
  INSERT INTO event_arrival_requests(event_id,request_id,identity_key,payload_hash,receipt)
  VALUES(p_event_id,p_request_id,identity,payload_hash,receipt);
  RETURN receipt;
END;
$$;
REVOKE ALL ON FUNCTION public.ganeya_edit_reserved_drink(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ganeya_edit_reserved_drink(uuid,uuid,uuid,uuid) TO service_role;

COMMIT;
