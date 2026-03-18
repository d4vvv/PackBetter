-- Smart Packing List - initial schema
-- Run this in Supabase SQL editor for MVP bootstrap.

create extension if not exists "pgcrypto";

create type public.trip_type as enum ('city', 'beach', 'hiking', 'business', 'weekend');

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  destination text not null check (char_length(destination) > 1),
  start_date date not null,
  end_date date not null,
  trip_type public.trip_type not null,
  travel_method text null,
  notes text null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now()),
  check (end_date >= start_date)
);

create table if not exists public.packing_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  item_name text not null check (char_length(item_name) > 0),
  quantity integer not null default 1 check (quantity > 0),
  is_packed boolean not null default false,
  sort_order integer not null default 0,
  weather_tag text null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists trips_user_id_idx on public.trips(user_id);
create index if not exists packing_items_trip_id_idx on public.packing_items(trip_id);
create index if not exists packing_items_user_id_idx on public.packing_items(user_id);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_updated_at_trips on public.trips;
create trigger set_updated_at_trips
before update on public.trips
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at_packing_items on public.packing_items;
create trigger set_updated_at_packing_items
before update on public.packing_items
for each row execute function public.set_updated_at();

alter table public.trips enable row level security;
alter table public.packing_items enable row level security;

drop policy if exists "trips_select_own" on public.trips;
create policy "trips_select_own"
on public.trips for select
using (auth.uid() = user_id);

drop policy if exists "trips_insert_own" on public.trips;
create policy "trips_insert_own"
on public.trips for insert
with check (auth.uid() = user_id);

drop policy if exists "trips_update_own" on public.trips;
create policy "trips_update_own"
on public.trips for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "trips_delete_own" on public.trips;
create policy "trips_delete_own"
on public.trips for delete
using (auth.uid() = user_id);

drop policy if exists "packing_items_select_own" on public.packing_items;
create policy "packing_items_select_own"
on public.packing_items for select
using (auth.uid() = user_id);

drop policy if exists "packing_items_insert_own" on public.packing_items;
create policy "packing_items_insert_own"
on public.packing_items for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.trips t
    where t.id = trip_id and t.user_id = auth.uid()
  )
);

drop policy if exists "packing_items_update_own" on public.packing_items;
create policy "packing_items_update_own"
on public.packing_items for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "packing_items_delete_own" on public.packing_items;
create policy "packing_items_delete_own"
on public.packing_items for delete
using (auth.uid() = user_id);
