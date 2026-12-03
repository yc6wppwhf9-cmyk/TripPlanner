-- TripDesk: Supabase schema (draft, NOT applied anywhere yet).
-- Mirrors src/lib/types.ts. Uses Supabase Auth users for login.

create type app_role as enum ('employee', 'manager', 'hr');
create type request_status as enum ('pending_manager', 'pending_hr', 'approved', 'booked', 'rejected', 'cancelled');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  role app_role not null default 'employee',
  department text,
  manager_id uuid references profiles(id)
);

create table travel_requests (
  id bigint generated always as identity primary key,
  employee_id uuid not null references profiles(id),
  purpose text not null,
  origin text not null,
  destination text not null,
  depart_date date not null,
  return_date date not null check (return_date >= depart_date),
  needs_flight boolean not null default true,
  needs_hotel boolean not null default true,
  estimated_budget numeric(10,2) not null default 0,
  notes text,
  status request_status not null default 'pending_manager',
  created_at timestamptz not null default now()
);

create table request_events (           -- approval trail
  id bigint generated always as identity primary key,
  request_id bigint not null references travel_requests(id) on delete cascade,
  actor_id uuid not null references profiles(id),
  action text not null,
  comment text,
  created_at timestamptz not null default now()
);

create table bookings (
  request_id bigint primary key references travel_requests(id) on delete cascade,
  flight_ref text,           -- provider offer id once a real API is connected
  hotel_ref text,
  flight_cost numeric(10,2) not null default 0,
  hotel_cost numeric(10,2) not null default 0,
  total numeric(10,2) generated always as (flight_cost + hotel_cost) stored,
  reference text not null,
  booked_by uuid not null references profiles(id),
  booked_at timestamptz not null default now()
);

-- Row level security: employees see their own, managers their team's, HR everything.
alter table profiles enable row level security;
alter table travel_requests enable row level security;
alter table request_events enable row level security;
alter table bookings enable row level security;

create function my_role() returns app_role language sql stable security definer set search_path = public
  as $$ select role from profiles where id = auth.uid() $$;

create policy "read profiles" on profiles for select to authenticated using (true);

create policy "see requests" on travel_requests for select to authenticated using (
  employee_id = auth.uid()
  or my_role() = 'hr'
  or exists (select 1 from profiles p where p.id = employee_id and p.manager_id = auth.uid())
);
create policy "create own requests" on travel_requests for insert to authenticated
  with check (employee_id = auth.uid());
create policy "approvers update" on travel_requests for update to authenticated using (
  my_role() = 'hr'
  or (status = 'pending_manager' and exists (select 1 from profiles p where p.id = employee_id and p.manager_id = auth.uid()))
  or (employee_id = auth.uid())  -- own cancel; enforce allowed transitions in a server action
);

create policy "see events" on request_events for select to authenticated using (
  exists (select 1 from travel_requests r where r.id = request_id)
);
create policy "add events" on request_events for insert to authenticated with check (actor_id = auth.uid());

create policy "see bookings" on bookings for select to authenticated using (
  exists (select 1 from travel_requests r where r.id = request_id)
);
create policy "hr books" on bookings for all to authenticated using (my_role() = 'hr') with check (my_role() = 'hr');
