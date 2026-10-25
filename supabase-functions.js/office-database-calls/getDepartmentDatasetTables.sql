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
    and exists (
      select 1
      from public."User Database" as user_profile
      where lower(user_profile.email) = lower((select auth.jwt() ->> 'email'))
        and left(
          dataset.table_name,
          char_length(user_profile.department) + 3
        ) = '[' || user_profile.department || '] '
    )
  order by dataset.table_name;
$$;

revoke all on function public.get_department_dataset_tables() from public;
revoke all on function public.get_department_dataset_tables() from anon;
grant execute on function public.get_department_dataset_tables() to authenticated;
