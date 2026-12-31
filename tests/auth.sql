create role anon; create role authenticated;
create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamp default now());
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('demo.uid',true),'')::uuid$$;
