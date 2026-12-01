create table if not exists public."User Registration Requests" (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  department text not null,
  requested_role text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  constraint user_registration_requests_status_check
    check (status in ('pending', 'approved', 'declining'))
);

alter table public."User Registration Requests"
  drop constraint if exists "User Registration Requests_status_check";
alter table public."User Registration Requests"
  drop constraint if exists user_registration_requests_status_check;
alter table public."User Registration Requests"
  add constraint user_registration_requests_status_check
    check (status in ('pending', 'approved', 'declining'));

alter table public."User Registration Requests" enable row level security;

revoke all on public."User Registration Requests" from anon, authenticated;
grant select on public."User Registration Requests" to authenticated;

drop policy if exists "Users can view their own registration request"
  on public."User Registration Requests";
create policy "Users can view their own registration request"
  on public."User Registration Requests"
  for select
  to authenticated
  using (auth_user_id = (select auth.uid()));

drop policy if exists "Department admins can view department requests"
  on public."User Registration Requests";
create policy "Department admins can view department requests"
  on public."User Registration Requests"
  for select
  to authenticated
  using (
    exists (
      select 1
      from public."User Database" as admin_profile
      where lower(admin_profile.email) = lower((select auth.jwt() ->> 'email'))
        and admin_profile.department = "User Registration Requests".department
        and lower(btrim(admin_profile.assigned_role)) = 'admin'
    )
  );

create or replace function public.create_user_registration_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  user_name text := nullif(btrim(new.raw_user_meta_data ->> 'name'), '');
  user_department text := nullif(btrim(new.raw_user_meta_data ->> 'department'), '');
  user_role text := nullif(btrim(new.raw_user_meta_data ->> 'requested_role'), '');
begin
  if user_name is null and user_department is null and user_role is null then
    return new;
  end if;

  if user_name is null or user_department is null or user_role is null then
    raise exception 'Name, department, and requested role are required';
  end if;

  insert into public."User Registration Requests"
    (auth_user_id, email, name, department, requested_role)
  values
    (new.id, new.email, user_name, user_department, user_role);

  return new;
end;
$$;

drop trigger if exists create_user_registration_request
  on auth.users;
create trigger create_user_registration_request
  after insert on auth.users
  for each row
  execute function public.create_user_registration_request();

create or replace function public.approve_user_registration(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  registration public."User Registration Requests"%rowtype;
  admin_profile public."User Database"%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to approve registrations';
  end if;

  select *
    into admin_profile
    from public."User Database"
    where lower(email) = lower((select auth.jwt() ->> 'email'))
    limit 1;

  if not found
    or lower(btrim(admin_profile.assigned_role)) <> 'admin' then
    raise exception 'Only department administrators can approve registrations';
  end if;

  select *
    into registration
    from public."User Registration Requests"
    where id = p_request_id and status = 'pending'
    for update;

  if not found then
    raise exception 'The registration request is missing or is no longer pending';
  end if;

  if registration.department <> admin_profile.department then
    raise exception 'You can only approve requests for your department';
  end if;

  insert into public."User Database" (email, name, department, assigned_role)
  values (
    registration.email,
    registration.name,
    registration.department,
    registration.requested_role
  );

  if pg_catalog.to_regprocedure(
    'public.refresh_department_dataset_permissions()'
  ) is not null then
    execute 'select public.refresh_department_dataset_permissions()';
  end if;

  update public."User Registration Requests"
    set status = 'approved', reviewed_at = now()
    where id = registration.id;
end;
$$;

revoke all on function public.create_user_registration_request() from public, anon, authenticated;
revoke all on function public.approve_user_registration(uuid) from public, anon;
grant execute on function public.approve_user_registration(uuid) to authenticated;

create or replace function public.claim_user_registration_decline(p_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  registration public."User Registration Requests"%rowtype;
  admin_profile public."User Database"%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to decline registrations';
  end if;

  select *
    into admin_profile
    from public."User Database"
    where lower(email) = lower((select auth.jwt() ->> 'email'))
    limit 1;

  if not found
    or lower(btrim(admin_profile.assigned_role)) <> 'admin' then
    raise exception 'Only department administrators can decline registrations';
  end if;

  select *
    into registration
    from public."User Registration Requests"
    where id = p_request_id and status in ('pending', 'declining')
    for update;

  if not found then
    raise exception 'The registration request is missing or is no longer pending';
  end if;

  if registration.department <> admin_profile.department then
    raise exception 'You can only decline requests for your department';
  end if;

  if registration.status = 'pending' then
    update public."User Registration Requests"
      set status = 'declining', reviewed_at = now()
      where id = registration.id;
  end if;

  return registration.auth_user_id;
end;
$$;

create or replace function public.restore_user_registration_decline(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin_profile public."User Database"%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to restore registrations';
  end if;

  select *
    into admin_profile
    from public."User Database"
    where lower(email) = lower((select auth.jwt() ->> 'email'))
    limit 1;

  if not found
    or lower(btrim(admin_profile.assigned_role)) <> 'admin' then
    raise exception 'Only department administrators can restore registrations';
  end if;

  update public."User Registration Requests"
    set status = 'pending', reviewed_at = null
    where id = p_request_id
      and status = 'declining'
      and department = admin_profile.department;

  if not found then
    raise exception 'The registration request could not be restored';
  end if;
end;
$$;

revoke all on function public.claim_user_registration_decline(uuid)
  from public, anon;
revoke all on function public.restore_user_registration_decline(uuid)
  from public, anon;
grant execute on function public.claim_user_registration_decline(uuid)
  to authenticated;
grant execute on function public.restore_user_registration_decline(uuid)
  to authenticated;
