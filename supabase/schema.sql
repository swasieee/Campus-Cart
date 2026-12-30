-- Optional free cloud database & image storage setup on Supabase (https://supabase.com)
-- Run this in Supabase SQL Editor, then add SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
-- COLLEGE_NAME, COLLEGE_ID, PRIVATE_INVITE_CODE, and AUTH_SECRET in env vars.

create table if not exists campus_users (
  id bigint generated always as identity primary key,
  name text not null,
  email text unique not null,
  password_hash text not null,
  department text not null default 'CSE',
  semester int not null default 3,
  phone text not null default '',
  role text not null default 'MEMBER',
  verified boolean not null default true,
  college_id text not null default 'campus-circle',
  created_at timestamptz not null default now()
);

alter table campus_users add column if not exists role text not null default 'MEMBER';
alter table campus_users add column if not exists verified boolean not null default true;
alter table campus_users add column if not exists college_id text not null default 'campus-circle';

create table if not exists campus_settings (
  id int primary key check (id = 1),
  college_name text not null default 'Campus Circle',
  invite_code text not null default 'CAMPUS-2026',
  allowed_domains jsonb not null default '[]'::jsonb,
  private_mode boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists campus_listings (
  id bigint generated always as identity primary key,
  title text not null,
  description text not null,
  price numeric not null default 0,
  price_min numeric not null default 0,
  price_max numeric not null default 0,
  listing_type text not null default 'SELL',
  category text not null default 'Books',
  semester int not null default 3,
  department text not null default 'CSE',
  image_urls jsonb not null default '[]'::jsonb,
  seller_name text not null,
  seller_email text not null,
  seller_phone text not null default '',
  college_id text not null default 'campus-circle',
  college_name text not null default 'Campus Circle',
  status text not null default 'AVAILABLE',
  created_at timestamptz not null default now()
);

alter table campus_listings add column if not exists college_id text not null default 'campus-circle';
alter table campus_listings add column if not exists college_name text not null default 'Campus Circle';

create table if not exists campus_messages (
  id bigint generated always as identity primary key,
  listing_id bigint not null references campus_listings(id) on delete cascade,
  sender_name text not null,
  sender_email text not null,
  text text not null,
  offer_amount numeric,
  offer_status text default 'PENDING',
  created_at timestamptz not null default now()
);

-- Create a public storage bucket named "listing-images" in Supabase Storage UI (or via SQL):
insert into storage.buckets (id, name, public)
values ('listing-images', 'listing-images', true)
on conflict (id) do nothing;
