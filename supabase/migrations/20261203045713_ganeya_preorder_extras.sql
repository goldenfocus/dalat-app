-- Allow guests to add to an unpaid Ganeya launch preorder without replacing its original contents.
BEGIN;
CREATE OR REPLACE FUNCTION public.arrival_reserve(p_event_id uuid,p_actor_id uuid,p_request_id uuid,p_payload jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e events%ROWTYPE; o event_preorders%ROWTYPE; req event_arrival_requests%ROWTYPE;
 items jsonb:=p_payload->'items'; identity text:=p_actor_id::text||':reserve'; hash text:=md5(p_payload::text);
 total integer:=0; count_items integer; r record; result jsonb; existing_line event_preorder_items%ROWTYPE;
 is_ganeya boolean; append_items boolean:=COALESCE((p_payload->>'addItems')::boolean,false);
 sponsor_item uuid:=NULLIF(p_payload->>'sponsoredItemId','')::uuid;
BEGIN
 IF p_actor_id IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE='28000'; END IF;
 IF p_request_id IS NULL OR jsonb_typeof(p_payload) IS DISTINCT FROM 'object' OR jsonb_typeof(items) IS DISTINCT FROM 'array'
 OR jsonb_array_length(items) NOT BETWEEN 1 AND 30 OR char_length(COALESCE(p_payload->>'note',''))>500 THEN RAISE EXCEPTION 'invalid_items' USING ERRCODE='22023'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_event_id::text||p_request_id::text,0));
 SELECT * INTO req FROM event_arrival_requests WHERE event_id=p_event_id AND request_id=p_request_id;
 IF FOUND THEN
  IF req.identity_key<>identity OR req.payload_hash<>hash THEN RAISE EXCEPTION 'request_conflict' USING ERRCODE='40001'; END IF;
  RETURN req.receipt;
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_event_id::text||p_actor_id::text,1));
 SELECT * INTO e FROM events WHERE id=p_event_id AND arrival_enabled AND status='published' AND (tribe_id IS NULL OR tribe_visibility='public') FOR SHARE;
 IF NOT FOUND OR now()>COALESCE(e.ends_at,e.starts_at+interval '6 hours')+interval '2 hours' THEN RAISE EXCEPTION 'event_not_open_for_preorder' USING ERRCODE='22023'; END IF;
 is_ganeya:=e.slug='sushi-language-exchange-ganeya-2026-12-03';
 IF append_items AND NOT is_ganeya THEN RAISE EXCEPTION 'invalid_items' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS(SELECT 1 FROM rsvps WHERE event_id=p_event_id AND user_id=p_actor_id AND status='going') THEN RAISE EXCEPTION 'rsvp_not_found' USING ERRCODE='22023'; END IF;
 PERFORM 1 FROM venues WHERE id=e.venue_id AND preorder_enabled FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'preorder_disabled' USING ERRCODE='22023'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(items) x WHERE jsonb_typeof(x) IS DISTINCT FROM 'object' OR COALESCE(x->>'qty','') !~ '^[0-9]{1,2}$' OR (x->>'qty')::integer NOT BETWEEN 1 AND 20) THEN RAISE EXCEPTION 'invalid_items' USING ERRCODE='22023'; END IF;
 PERFORM i.id FROM jsonb_array_elements(items) x JOIN venue_menu_items i ON i.id=(x->>'item_id')::uuid JOIN venue_menu_sections s ON s.id=i.section_id WHERE i.venue_id=e.venue_id FOR SHARE OF i,s;
 SELECT count(*) INTO count_items FROM jsonb_array_elements(items) x JOIN venue_menu_items i ON i.id=(x->>'item_id')::uuid JOIN venue_menu_sections s ON s.id=i.section_id WHERE i.venue_id=e.venue_id AND i.is_available AND NOT i.is_sold_out AND s.is_visible;
 IF count_items<>jsonb_array_length(items) OR (SELECT count(DISTINCT (x->>'item_id',COALESCE(x->'selected_options','{}'::jsonb))) FROM jsonb_array_elements(items) x)<>count_items THEN RAISE EXCEPTION 'item_unavailable' USING ERRCODE='22023'; END IF;
 PERFORM opt.price_vnd FROM jsonb_array_elements(items) x CROSS JOIN LATERAL resolve_menu_options((x->>'item_id')::uuid,COALESCE(x->'selected_options','{}'::jsonb)) opt;
 IF is_ganeya AND sponsor_item IS NOT NULL AND NOT EXISTS(
  SELECT 1 FROM jsonb_array_elements(items) x
  JOIN venue_menu_items i ON i.id=(x->>'item_id')::uuid
  JOIN venue_menu_sections s ON s.id=i.section_id
  CROSS JOIN LATERAL resolve_menu_options(i.id,COALESCE(x->'selected_options','{}'::jsonb)) opt
  WHERE i.id=sponsor_item AND s.slug IN ('ganeya-juices','ganeya-smoothies','ganeya-soft-drinks-beer')
  AND opt.price_vnd<=50000
 ) THEN RAISE EXCEPTION 'invalid_sponsor_item' USING ERRCODE='22023'; END IF;
 SELECT * INTO o FROM event_preorders WHERE event_id=p_event_id AND user_id=p_actor_id AND status IN ('pending','confirmed') FOR UPDATE;
 IF FOUND AND append_items THEN
  IF o.sponsor_item_id IS NOT NULL AND sponsor_item IS NOT NULL THEN RAISE EXCEPTION 'sponsor_already_used' USING ERRCODE='22023'; END IF;
  IF o.paid_at IS NOT NULL THEN RAISE EXCEPTION 'existing_order' USING ERRCODE='40001'; END IF;
  FOR r IN
   SELECT i.id,opt.name,opt.price_vnd,opt.selected_options,(x->>'qty')::integer qty
   FROM jsonb_array_elements(items) x JOIN venue_menu_items i ON i.id=(x->>'item_id')::uuid
   CROSS JOIN LATERAL resolve_menu_options(i.id,COALESCE(x->'selected_options','{}'::jsonb)) opt
  LOOP
   SELECT * INTO existing_line FROM event_preorder_items
   WHERE preorder_id=o.id AND menu_item_id=r.id AND selected_options=r.selected_options
    AND unit_price_vnd=r.price_vnd ORDER BY id LIMIT 1 FOR UPDATE;
   IF FOUND THEN
    IF existing_line.qty+r.qty>20 THEN RAISE EXCEPTION 'invalid_items' USING ERRCODE='22023'; END IF;
    UPDATE event_preorder_items SET qty=qty+r.qty WHERE id=existing_line.id;
   ELSE
    INSERT INTO event_preorder_items(preorder_id,menu_item_id,name_snapshot,unit_price_vnd,qty,selected_options)
    VALUES(o.id,r.id,r.name,r.price_vnd,r.qty,r.selected_options);
   END IF;
   total:=total+r.price_vnd*r.qty;
  END LOOP;
  UPDATE event_preorders SET total_vnd=total_vnd+total,
   note=NULLIF(concat_ws(chr(10),note,NULLIF(btrim(p_payload->>'note'),'')),'')
  WHERE id=o.id;
 ELSIF FOUND THEN
  IF (SELECT jsonb_agg(jsonb_build_object('item_id',menu_item_id,'qty',qty,'selected_options',selected_options) ORDER BY menu_item_id,selected_options::text) FROM event_preorder_items WHERE preorder_id=o.id)
  IS DISTINCT FROM (SELECT jsonb_agg(jsonb_build_object('item_id',(x->>'item_id')::uuid,'qty',(x->>'qty')::integer,'selected_options',COALESCE(x->'selected_options','{}'::jsonb)) ORDER BY (x->>'item_id')::uuid,COALESCE(x->'selected_options','{}'::jsonb)::text) FROM jsonb_array_elements(items) x) THEN RAISE EXCEPTION 'existing_order' USING ERRCODE='40001'; END IF;
 ELSE
  INSERT INTO event_preorders(event_id,venue_id,user_id,request_id,note,is_reservation,participant_id) VALUES(p_event_id,e.venue_id,p_actor_id,p_request_id,NULLIF(btrim(p_payload->>'note'),''),true,(SELECT id FROM event_arrival_participants WHERE event_id=p_event_id AND user_id=p_actor_id)) RETURNING * INTO o;
  FOR r IN SELECT i.id,opt.name,opt.price_vnd,opt.selected_options,(x->>'qty')::integer qty FROM jsonb_array_elements(items) x JOIN venue_menu_items i ON i.id=(x->>'item_id')::uuid CROSS JOIN LATERAL resolve_menu_options(i.id,COALESCE(x->'selected_options','{}'::jsonb)) opt LOOP
   INSERT INTO event_preorder_items(preorder_id,menu_item_id,name_snapshot,unit_price_vnd,qty,selected_options) VALUES(o.id,r.id,r.name,r.price_vnd,r.qty,r.selected_options);
   total:=total+r.price_vnd*r.qty;
  END LOOP;
  UPDATE event_preorders SET total_vnd=total WHERE id=o.id;
 END IF;
 PERFORM arrival_apply_sponsor(o.id,p_actor_id,sponsor_item);
 SELECT jsonb_build_object('order',to_jsonb(p)||jsonb_build_object('items',(SELECT jsonb_agg(to_jsonb(i)) FROM event_preorder_items i WHERE i.preorder_id=p.id))) INTO result FROM event_preorders p WHERE p.id=o.id;
 INSERT INTO event_arrival_requests(event_id,request_id,identity_key,payload_hash,receipt) VALUES(p_event_id,p_request_id,identity,hash,result);
 RETURN result;
END;
$$;
COMMIT;
