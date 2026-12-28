-- Always run in a transaction. Only disposable request rows are created.
begin;
do $$
begin
  if has_table_privilege('anon','public.event_discovery','select')
     or has_table_privilege('authenticated','public.event_discovery','select')
     or has_table_privilege('anon','public.event_listing_requests','select')
     or has_table_privilege('authenticated','public.event_listing_requests','update')
     or has_function_privilege('authenticated','public.review_event_listing(uuid,uuid,boolean)','execute') then
    raise exception 'Invalid private data grants';
  end if;
  if exists(select 1 from public.events where (curator_id is not null and organizer_id is not null)
     or (source_platform='whatsapp' and (external_chat_url is not null or
       source_metadata ?| array['sender','source_text_evidence','group_name','group_jid','message_id']))) then
    raise exception 'Public source leaked';
  end if;
  begin
    insert into public.organizers(name,slug) values('Life in Đà Lạt','life-in-da-lat');
    raise exception 'Reserved identity recreated';
  exception when check_violation then null;
  end;
end $$;

set local role service_role;
do $$
declare target public.events%rowtype; reviewer uuid; claimant uuid; request uuid; other uuid;
begin
  select * into strict target from public.events where curator_id is not null and status='published'
     and source_platform='whatsapp' and series_id is null limit 1;
  select id into strict reviewer from public.profiles where role in ('admin','superadmin') and not is_ghost limit 1;
  select id into strict claimant from public.profiles where id not in (reviewer,target.created_by)
    and role='user' and not is_ghost and not is_private and username is not null and length(trim(display_name))>0 limit 1;
  select id into strict other from public.organizers where is_verified and archived_at is null limit 1;
  update public.events set organizer_id=other,source_metadata=source_metadata||'{"sender":"fixture","group_jid":"fixture"}'::jsonb
    where id=target.id;
  if exists(select 1 from public.events where id=target.id and (organizer_id is not null or source_metadata ? 'sender')) then
    raise exception 'Source became a host'; end if;
  begin
    insert into public.events(slug,title,location_name,starts_at,status,created_by,source_platform)
      values ('duplicate-test-'||gen_random_uuid(),target.title,target.location_name,target.starts_at,'draft',target.created_by,'scout');
    raise exception 'Duplicate accepted';
  exception when unique_violation then null;
  end;
  insert into public.event_listing_requests(event_id,requester_id,kind,details)
    values(target.id,claimant,'claim','Test only, roll back') returning id into request;
  if public.review_event_listing(request,claimant,true) then raise exception 'Self approval'; end if;
  if not public.review_event_listing(request,reviewer,true) then raise exception 'Claim failed'; end if;
  if public.review_event_listing(request,reviewer,true) then raise exception 'Claim replayed'; end if;
  if not exists(select 1 from public.events where id=target.id and attribution_kind='creator'
       and created_by=claimant and event_creator_id=claimant and curator_id is null) then
    raise exception 'No manager access'; end if;
  insert into public.event_listing_requests(event_id,requester_id,kind,details)
    values(target.id,claimant,'remove','Test only, roll back') returning id into request;
  if not public.review_event_listing(request,reviewer,true) then raise exception 'Removal failed'; end if;
  update public.events set status='published' where id=target.id;
  if exists(select 1 from public.events where id=target.id and status='published') then raise exception 'Removed listing republished'; end if;
end $$;
reset role;
rollback;
