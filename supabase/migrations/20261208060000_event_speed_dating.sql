-- Event-only dating data stays outside the public RSVP, profile and translation stores.
create table public.event_speed_dating_rooms (
  event_id uuid primary key references public.events(id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);

alter table public.event_speed_dating_rooms enable row level security;
revoke all on table public.event_speed_dating_rooms from public, anon, authenticated;
grant select, insert, update on table public.event_speed_dating_rooms to service_role;
