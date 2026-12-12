-- EarnIt + Reverse Availability + Sleeping Inventory + Ikshana Go Delivery Schema
-- Safe to run in Supabase SQL Editor (non-destructive if core tables already exist)

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  area text,
  lat double precision,
  lng double precision,
  is_verified boolean default false,
  role text default 'customer' check (role in ('customer','owner','agent','admin')),
  created_at timestamptz default now()
);

create table if not exists categories (
  id serial primary key,
  name text not null,
  type text check (type in ('item','skill')) not null
);

create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) on delete cascade,
  category_id int references categories(id),
  title text not null,
  description text,
  type text check (type in ('item','skill')) not null,
  price_per_day numeric not null,
  price_with_owner numeric,
  deposit numeric default 0,
  photo_url text,
  area text,
  lat double precision,
  lng double precision,
  is_active boolean default true,
  last_rented_at timestamptz default now(),
  created_at timestamptz default now()
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references profiles(id),
  start_date date not null,
  end_date date not null,
  total_amount numeric default 0,
  deposit_total numeric default 0,
  delivery_mode text default 'self_pickup' check (delivery_mode in ('self_pickup','delivery')),
  delivery_fee numeric default 0,
  status text default 'pending' check (status in ('pending','confirmed','in_use','returned','completed','cancelled')),
  created_at timestamptz default now()
);

create table if not exists booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references bookings(id) on delete cascade,
  listing_id uuid references listings(id),
  owner_id uuid references profiles(id),
  option text check (option in ('item_only','item_with_owner')) not null,
  price numeric not null,
  deposit numeric default 0,
  status text default 'pending' check (status in ('pending','accepted','declined','handed_over','returned','cancelled'))
);

create table if not exists condition_photos (
  id uuid primary key default gen_random_uuid(),
  booking_item_id uuid references booking_items(id) on delete cascade,
  stage text check (stage in ('handover','return')) not null,
  photo_url text not null,
  uploaded_by uuid references profiles(id),
  created_at timestamptz default now()
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  booking_item_id uuid references booking_items(id) on delete cascade,
  reviewer_id uuid references profiles(id),
  reviewee_id uuid references profiles(id),
  rating int check (rating between 1 and 5) not null,
  comment text,
  created_at timestamptz default now()
);

-- Reverse Availability Search & Private/Sleeping Inventory
create table if not exists owned_inventory (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) on delete cascade,
  title text not null,
  category_name text not null,
  description text,
  estimated_daily_price numeric default 300,
  photo_url text,
  area text,
  lat double precision,
  lng double precision,
  is_public_listing boolean default false,
  linked_listing_id uuid references listings(id) on delete set null,
  last_used_or_rented_at timestamptz default (now() - interval '60 days'),
  created_at timestamptz default now()
);

create table if not exists reverse_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references profiles(id) on delete cascade,
  item_query text not null,
  needed_date date not null,
  max_budget_per_day numeric default 1000,
  notes text,
  area text,
  lat double precision,
  lng double precision,
  status text default 'open' check (status in ('open','matched','fulfilled','closed')),
  created_at timestamptz default now()
);

create table if not exists reverse_request_pings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references reverse_requests(id) on delete cascade,
  owner_id uuid references profiles(id) on delete cascade,
  item_title text not null,
  suggested_price numeric not null,
  is_unlisted_inventory boolean default false,
  status text default 'pinged' check (status in ('matched','pinged','owner_accepted','owner_declined')),
  owner_note text,
  created_at timestamptz default now()
);

-- Ikshana Go: Delivery Agents, Requests, Settings, Reviews, Complaints & Notifications
create table if not exists delivery_agents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  full_name text not null,
  phone text not null,
  email text not null,
  photo_url text,
  area text not null,
  lat double precision not null,
  lng double precision not null,
  service_areas text[] default '{}',
  availability_status text default 'available' check (availability_status in ('available','unavailable')),
  vehicle_type text not null,
  gov_id_type text not null,
  gov_id_masked text not null,
  gov_id_verified boolean default false,
  approval_status text default 'pending' check (approval_status in ('pending','approved','rejected','suspended')),
  rating numeric default 5.0,
  review_count int default 0,
  completed_deliveries int default 0,
  total_earnings numeric default 0,
  created_at timestamptz default now()
);

create table if not exists delivery_settings (
  id int primary key default 1,
  base_fee numeric default 35,
  per_km_rate numeric default 12,
  min_fee numeric default 35,
  agent_payout_ratio numeric default 0.85,
  updated_at timestamptz default now()
);

insert into delivery_settings (id, base_fee, per_km_rate, min_fee, agent_payout_ratio)
values (1, 35, 12, 35, 0.85)
on conflict (id) do nothing;

create table if not exists delivery_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references bookings(id) on delete cascade,
  customer_id uuid references profiles(id),
  owner_id uuid references profiles(id),
  item_summary text not null,
  pickup_area text not null,
  pickup_lat double precision not null,
  pickup_lng double precision not null,
  dropoff_address text not null,
  dropoff_landmark text,
  dropoff_lat double precision not null,
  dropoff_lng double precision not null,
  customer_phone text not null,
  distance_km numeric not null,
  delivery_fee numeric not null,
  agent_payout numeric not null,
  stage text default 'delivery_requested' check (stage in (
    'delivery_requested','finding_agents','agent_accepted','owner_notified',
    'item_collected','in_transit','reached_customer','otp_verified','completed','cancelled'
  )),
  assigned_agent_id uuid references delivery_agents(id),
  otp_code text not null,
  owner_handover_confirmed boolean default false,
  pickup_photo_url text,
  delivery_proof_photo_url text,
  cancelled_reason text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists delivery_reviews (
  id uuid primary key default gen_random_uuid(),
  delivery_request_id uuid references delivery_requests(id) on delete cascade,
  agent_id uuid references delivery_agents(id) on delete cascade,
  reviewer_id uuid references profiles(id),
  rating int check (rating between 1 and 5) not null,
  comment text,
  created_at timestamptz default now()
);

create table if not exists delivery_complaints (
  id uuid primary key default gen_random_uuid(),
  delivery_request_id uuid references delivery_requests(id) on delete cascade,
  reporter_id uuid references profiles(id),
  subject text not null,
  description text not null,
  status text default 'open' check (status in ('open','resolved','dismissed')),
  admin_note text,
  created_at timestamptz default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  role_target text check (role_target in ('customer','owner','agent','admin')),
  title text not null,
  message text not null,
  link text default '/bookings',
  read boolean default false,
  created_at timestamptz default now()
);

-- Unified Properties & Spaces, Private Document Verification, and Payment Receipts
create table if not exists properties_spaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) on delete cascade,
  category text not null check (category in (
    'residential','commercial','farmhouses','agricultural','function_halls','schools','bachelor_rooms'
  )),
  subcategory text not null,
  purpose text not null check (purpose in ('rent','sale')),
  title text not null,
  description text,
  location text not null,
  city text not null,
  lat double precision not null,
  lng double precision not null,
  price numeric not null,
  price_unit text not null,
  deposit numeric default 0,
  size_label text,
  photo_url text,
  available_from date,
  verification_status text default 'unverified' check (
    verification_status in ('unverified','pending','approved','rejected','more_docs_requested')
  ),
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- Protected verification documents (restricted to owner + admin, never exposed publicly)
create table if not exists property_verifications (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references properties_spaces(id) on delete cascade,
  owner_id uuid references profiles(id) on delete cascade,
  documents jsonb not null default '[]'::jsonb,
  status text default 'pending' check (
    status in ('pending','approved','rejected','more_docs_requested')
  ),
  admin_note text,
  submitted_at timestamptz default now(),
  reviewed_at timestamptz
);

create table if not exists payment_transactions (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique,
  booking_id text not null,
  customer_id uuid references profiles(id),
  owner_id uuid references profiles(id),
  item_title text not null,
  booking_kind text default 'rental' check (booking_kind in ('rental','property_space')),
  payment_method text not null check (payment_method in ('gpay_upi','phonepe_upi','razorpay_card','cash_cod')),
  payment_plan text not null check (payment_plan in ('full','advance')),
  total_booking_amount numeric not null,
  paid_amount numeric not null,
  remaining_balance numeric default 0,
  security_deposit numeric default 0,
  owner_approved_offline boolean default false,
  gateway_ref text not null,
  verified_on_server boolean default true,
  status text not null check (status in ('paid','partial_advance','cash_due','refunded')),
  created_at timestamptz default now()
);
