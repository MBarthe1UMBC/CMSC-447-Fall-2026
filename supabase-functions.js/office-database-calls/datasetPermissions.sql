-- Apply once in the Supabase SQL editor before deploying the permission-aware UI.
-- Existing department policies remain; restrictive policies below apply per-user grants too.
create table if not exists public.user_dataset_permissions (
  id bigint generated always as identity primary key,
  user_email text not null,
  department text not null,
  dataset_table text not null,
  can_view boolean not null default false,
  can_add boolean not null default false,
  can_edit boolean not null default false,
  can_delete boolean not null default false,
  can_manage_charts boolean not null default false,
  can_create_reports boolean not null default false,
  created_at timestamptz not null default now(),
  constraint user_dataset_permissions_email_lowercase
    check (user_email = lower(btrim(user_email))),
  constraint user_dataset_permissions_dataset_department
    check (
      left(dataset_table, char_length(department) + 3) =
      '[' || department || '] '
    ),
  constraint user_dataset_permissions_user_dataset_unique
    unique (user_email, dataset_table)
);

alter table public.user_dataset_permissions enable row level security;

revoke all on public.user_dataset_permissions from public, anon;
grant select, insert, update, delete
  on public.user_dataset_permissions to authenticated;

create or replace function public.can_manage_department_user_permission(
  p_user_email text,
  p_department text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public."User Database" as admin_profile
    where lower(btrim(admin_profile.email)) =
          lower(btrim((select auth.jwt() ->> 'email')))
      and admin_profile.department = p_department
      and lower(btrim(admin_profile.assigned_role)) = 'admin'
  )
  and exists (
    select 1
    from public."User Database" as target_profile
    where lower(btrim(target_profile.email)) = lower(btrim(p_user_email))
      and target_profile.department = p_department
  );
$$;

revoke all on function public.can_manage_department_user_permission(text, text)
  from public, anon;
grant execute on function public.can_manage_department_user_permission(text, text)
  to authenticated;

drop policy if exists "Users can read own dataset permissions"
  on public.user_dataset_permissions;
create policy "Users can read own dataset permissions"
  on public.user_dataset_permissions
  for select to authenticated
  using (
    user_email = lower(btrim((select auth.jwt() ->> 'email')))
    or public.can_manage_department_user_permission(
      user_email,
      department
    )
  );

drop policy if exists "Department admins can insert dataset permissions"
  on public.user_dataset_permissions;
create policy "Department admins can insert dataset permissions"
  on public.user_dataset_permissions
  for insert to authenticated
  with check (
    public.can_manage_department_user_permission(
      user_email,
      department
    )
  );

drop policy if exists "Department admins can update dataset permissions"
  on public.user_dataset_permissions;
create policy "Department admins can update dataset permissions"
  on public.user_dataset_permissions
  for update to authenticated
  using (
    public.can_manage_department_user_permission(
      user_email,
      department
    )
  )
  with check (
    public.can_manage_department_user_permission(
      user_email,
      department
    )
  );

drop policy if exists "Department admins can delete dataset permissions"
  on public.user_dataset_permissions;
create policy "Department admins can delete dataset permissions"
  on public.user_dataset_permissions
  for delete to authenticated
  using (
    public.can_manage_department_user_permission(
      user_email,
      department
    )
  );

create or replace function public.has_dataset_permission(
  p_dataset_table text,
  p_action text
)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller_email text := lower(btrim((select auth.jwt() ->> 'email')));
begin
  if caller_email is null
    or p_dataset_table is null
    or p_action not in (
      'view',
      'add',
      'edit',
      'delete',
      'manage_charts',
      'create_reports'
    )
  then
    return false;
  end if;

  if not exists (
    select 1
    from public."User Database" as profile
    where lower(btrim(profile.email)) = caller_email
      and left(
        p_dataset_table,
        char_length(profile.department) + 3
      ) = '[' || profile.department || '] '
  ) then
    return false;
  end if;

  if exists (
    select 1
    from public."User Database" as profile
    where lower(btrim(profile.email)) = caller_email
      and left(
        p_dataset_table,
        char_length(profile.department) + 3
      ) = '[' || profile.department || '] '
      and lower(btrim(profile.assigned_role)) = 'admin'
  ) then
    return true;
  end if;

  return exists (
    select 1
    from public.user_dataset_permissions as permission
    where permission.user_email = caller_email
      and permission.dataset_table = p_dataset_table
      and permission.can_view
      and case p_action
        when 'view' then permission.can_view
        when 'add' then permission.can_add
        when 'edit' then permission.can_edit
        when 'delete' then permission.can_delete
        when 'manage_charts' then permission.can_manage_charts
        when 'create_reports' then permission.can_create_reports
        else false
      end
  );
end;
$$;

revoke all on function public.has_dataset_permission(text, text)
  from public;
revoke all on function public.has_dataset_permission(text, text)
  from anon;
grant execute on function public.has_dataset_permission(text, text)
  to anon, authenticated;

create or replace function public.get_department_users()
returns table (
  email text,
  name text,
  assigned_role text,
  department text
)
language sql
stable
security definer
set search_path = ''
as $$
  with admin_department as (
    select profile.department
    from public."User Database" as profile
    where lower(btrim(profile.email)) =
          lower(btrim((select auth.jwt() ->> 'email')))
      and lower(btrim(profile.assigned_role)) = 'admin'
  )
  select
    target.email::text,
    target.name::text,
    target.assigned_role::text,
    target.department::text
  from public."User Database" as target
  join admin_department
    on admin_department.department = target.department
  where target.email is not null
  order by lower(target.name), lower(target.email);
$$;

revoke all on function public.get_department_users() from public;
revoke all on function public.get_department_users() from anon;
grant execute on function public.get_department_users() to authenticated;

insert into public.user_dataset_permissions (
  user_email,
  department,
  dataset_table,
  can_view,
  can_add,
  can_edit,
  can_delete,
  can_manage_charts,
  can_create_reports
)
select
  lower(btrim(profile.email)),
  profile.department,
  dataset.table_name,
  true,
  false,
  lower(btrim(coalesce(profile.assigned_role, ''))) = 'data analyst',
  lower(btrim(coalesce(profile.assigned_role, ''))) = 'data analyst',
  lower(btrim(coalesce(profile.assigned_role, ''))) = 'data analyst',
  lower(btrim(coalesce(profile.assigned_role, ''))) = 'department representative'
from public."User Database" as profile
join information_schema.tables as dataset
  on dataset.table_schema = 'public'
  and dataset.table_type = 'BASE TABLE'
  and left(
    dataset.table_name,
    char_length(profile.department) + 3
  ) = '[' || profile.department || '] '
where profile.email is not null
  and profile.department is not null
on conflict (user_email, dataset_table) do nothing;

do $$
declare
  dataset record;
begin
  for dataset in
    select relation_info.relname as table_name
    from pg_catalog.pg_class as relation_info
    join pg_catalog.pg_namespace as schema_info
      on schema_info.oid = relation_info.relnamespace
    where schema_info.nspname = 'public'
      and relation_info.relkind in ('r', 'p')
      and left(relation_info.relname, 1) = '['
      and position('] ' in relation_info.relname) > 2
  loop
    execute format(
      'alter table public.%I enable row level security',
      dataset.table_name
    );

    execute format(
      'drop policy if exists %I on public.%I',
      'dataset_permissions_select',
      dataset.table_name
    );
    execute format(
      'create policy %I on public.%I as restrictive for select to public using (public.has_dataset_permission(%L, %L))',
      'dataset_permissions_select',
      dataset.table_name,
      dataset.table_name,
      'view'
    );

    execute format(
      'drop policy if exists %I on public.%I',
      'dataset_permissions_insert',
      dataset.table_name
    );
    execute format(
      'create policy %I on public.%I as restrictive for insert to public with check (public.has_dataset_permission(%L, %L))',
      'dataset_permissions_insert',
      dataset.table_name,
      dataset.table_name,
      'add'
    );

    execute format(
      'drop policy if exists %I on public.%I',
      'dataset_permissions_update',
      dataset.table_name
    );
    execute format(
      'create policy %I on public.%I as restrictive for update to public using (public.has_dataset_permission(%L, %L)) with check (public.has_dataset_permission(%L, %L))',
      'dataset_permissions_update',
      dataset.table_name,
      dataset.table_name,
      'edit',
      dataset.table_name,
      'edit'
    );

    execute format(
      'drop policy if exists %I on public.%I',
      'dataset_permissions_delete',
      dataset.table_name
    );
    execute format(
      'create policy %I on public.%I as restrictive for delete to public using (public.has_dataset_permission(%L, %L))',
      'dataset_permissions_delete',
      dataset.table_name,
      dataset.table_name,
      'delete'
    );
  end loop;
end;
$$;

do $$
begin
  if to_regclass('public.dataset_charts') is not null then
    alter table public.dataset_charts enable row level security;

    drop policy if exists "dataset permissions chart select"
      on public.dataset_charts;
    create policy "dataset permissions chart select"
      on public.dataset_charts as restrictive
      for select to public
      using (
        public.has_dataset_permission(dataset_name, 'view')
      );

    drop policy if exists "dataset permissions chart insert"
      on public.dataset_charts;
    create policy "dataset permissions chart insert"
      on public.dataset_charts as restrictive
      for insert to public
      with check (
        public.has_dataset_permission(dataset_name, 'manage_charts')
      );

    drop policy if exists "dataset permissions chart update"
      on public.dataset_charts;
    create policy "dataset permissions chart update"
      on public.dataset_charts as restrictive
      for update to public
      using (
        public.has_dataset_permission(dataset_name, 'manage_charts')
      )
      with check (
        public.has_dataset_permission(dataset_name, 'manage_charts')
      );

    drop policy if exists "dataset permissions chart delete"
      on public.dataset_charts;
    create policy "dataset permissions chart delete"
      on public.dataset_charts as restrictive
      for delete to public
      using (
        public.has_dataset_permission(dataset_name, 'manage_charts')
      );
  end if;
end;
$$;

create or replace function public.refresh_department_dataset_permissions()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_email text := lower(btrim((select auth.jwt() ->> 'email')));
  caller_department text;
  dataset record;
begin
  select profile.department
  into caller_department
  from public."User Database" as profile
  where lower(btrim(profile.email)) = caller_email
    and lower(btrim(profile.assigned_role)) = 'admin'
  limit 1;

  if caller_department is null then
    raise exception 'Only department admins can initialize dataset permissions';
  end if;

  for dataset in
    select relation_info.relname as table_name
    from pg_catalog.pg_class as relation_info
    join pg_catalog.pg_namespace as schema_info
      on schema_info.oid = relation_info.relnamespace
    where schema_info.nspname = 'public'
      and relation_info.relkind in ('r', 'p')
      and left(
        relation_info.relname,
        char_length(caller_department) + 3
      ) = '[' || caller_department || '] '
  loop
    insert into public.user_dataset_permissions (
      user_email,
      department,
      dataset_table,
      can_view,
      can_add,
      can_edit,
      can_delete,
      can_manage_charts,
      can_create_reports
    )
    select
      lower(btrim(profile.email)),
      caller_department,
      dataset.table_name,
      true,
      false,
      lower(btrim(coalesce(profile.assigned_role, ''))) = 'data analyst',
      lower(btrim(coalesce(profile.assigned_role, ''))) = 'data analyst',
      lower(btrim(coalesce(profile.assigned_role, ''))) = 'data analyst',
      lower(btrim(coalesce(profile.assigned_role, ''))) = 'department representative'
    from public."User Database" as profile
    where profile.department = caller_department
      and profile.email is not null
    on conflict (user_email, dataset_table) do nothing;

    execute format(
      'alter table public.%I enable row level security',
      dataset.table_name
    );

    execute format('drop policy if exists %I on public.%I',
      'dataset_permissions_select', dataset.table_name);
    execute format(
      'create policy %I on public.%I as restrictive for select to public using (public.has_dataset_permission(%L, %L))',
      'dataset_permissions_select',
      dataset.table_name,
      dataset.table_name,
      'view'
    );

    execute format('drop policy if exists %I on public.%I',
      'dataset_permissions_insert', dataset.table_name);
    execute format(
      'create policy %I on public.%I as restrictive for insert to public with check (public.has_dataset_permission(%L, %L))',
      'dataset_permissions_insert',
      dataset.table_name,
      dataset.table_name,
      'add'
    );

    execute format('drop policy if exists %I on public.%I',
      'dataset_permissions_update', dataset.table_name);
    execute format(
      'create policy %I on public.%I as restrictive for update to public using (public.has_dataset_permission(%L, %L)) with check (public.has_dataset_permission(%L, %L))',
      'dataset_permissions_update',
      dataset.table_name,
      dataset.table_name,
      'edit',
      dataset.table_name,
      'edit'
    );

    execute format('drop policy if exists %I on public.%I',
      'dataset_permissions_delete', dataset.table_name);
    execute format(
      'create policy %I on public.%I as restrictive for delete to public using (public.has_dataset_permission(%L, %L))',
      'dataset_permissions_delete',
      dataset.table_name,
      dataset.table_name,
      'delete'
    );
  end loop;
end;
$$;

revoke all on function public.refresh_department_dataset_permissions()
  from public, anon;
grant execute on function public.refresh_department_dataset_permissions()
  to authenticated;

create or replace function public.get_department_dataset_tables()
returns table (table_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select dataset.table_name
  from information_schema.tables as dataset
  join pg_catalog.pg_namespace as schema_info
    on schema_info.nspname = dataset.table_schema
  join pg_catalog.pg_class as relation_info
    on relation_info.relnamespace = schema_info.oid
    and relation_info.relname = dataset.table_name
  where dataset.table_schema = 'public'
    and dataset.table_type = 'BASE TABLE'
    and relation_info.relrowsecurity
    and pg_catalog.has_table_privilege('authenticated', relation_info.oid, 'SELECT')
    and public.has_dataset_permission(dataset.table_name, 'view')
  order by dataset.table_name;
$$;

revoke all on function public.get_department_dataset_tables() from public;
revoke all on function public.get_department_dataset_tables() from anon;
grant execute on function public.get_department_dataset_tables() to authenticated;
