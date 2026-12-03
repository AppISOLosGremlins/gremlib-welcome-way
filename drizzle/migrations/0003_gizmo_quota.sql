-- Shared, atomic quotas. No message content is stored.
create table public.gizmo_usage (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  day_start date not null,
  day_count integer not null default 0,
  minute_start timestamptz not null,
  minute_count integer not null default 0
);
grant all on public.gizmo_usage to service_role;
alter table public.gizmo_usage enable row level security;
revoke all on public.gizmo_usage from anon, authenticated;

create or replace function public.consume_gizmo_quota() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  stamp timestamptz := clock_timestamp();
  today date := (stamp at time zone 'UTC')::date;
  usage public.gizmo_usage%rowtype;
begin
  if caller is null then raise exception 'Authentication required'; end if;
  insert into public.gizmo_usage(user_id, day_start, minute_start)
    values(caller, today, stamp) on conflict (user_id) do nothing;
  select * into usage from public.gizmo_usage where user_id = caller for update;
  if usage.day_start <> today then usage.day_count := 0; end if;
  if stamp >= usage.minute_start + interval '1 minute' then
    usage.minute_start := stamp; usage.minute_count := 0;
  end if;
  if usage.day_count >= 40 or usage.minute_count >= 6 then return false; end if;
  update public.gizmo_usage set day_start = today, day_count = usage.day_count + 1,
    minute_start = usage.minute_start, minute_count = usage.minute_count + 1 where user_id = caller;
  return true;
end;
$$;
revoke all on function public.consume_gizmo_quota() from public, anon;
grant execute on function public.consume_gizmo_quota() to authenticated;
