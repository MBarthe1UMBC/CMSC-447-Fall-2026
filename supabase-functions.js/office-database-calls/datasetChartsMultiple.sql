-- Keep existing chart rows. Remove the unique department/dataset constraint
-- so each existing row remains a chart and additional charts can be inserted.
do $$
declare
  unique_constraint record;
  unique_index record;
  chart_id_attnum smallint;
  department_attnum smallint;
  dataset_name_attnum smallint;
begin
  select attnum into chart_id_attnum
  from pg_attribute
  where attrelid = 'public.dataset_charts'::regclass
    and attname = 'id'
    and not attisdropped;

  select attnum into department_attnum
  from pg_attribute
  where attrelid = 'public.dataset_charts'::regclass
    and attname = 'department'
    and not attisdropped;

  select attnum into dataset_name_attnum
  from pg_attribute
  where attrelid = 'public.dataset_charts'::regclass
    and attname = 'dataset_name'
    and not attisdropped;

  if chart_id_attnum is null or department_attnum is null or dataset_name_attnum is null then
    raise exception 'dataset_charts must contain id, department, and dataset_name columns';
  end if;

  if not exists (
    select 1
    from pg_index index_row
    where index_row.indrelid = 'public.dataset_charts'::regclass
      and index_row.indisunique
      and index_row.indisvalid
      and index_row.indisready
      and index_row.indnkeyatts = 1
      and index_row.indkey[0] = chart_id_attnum
      and index_row.indpred is null
      and index_row.indexprs is null
  ) then
    raise exception 'dataset_charts.id must have a valid, non-partial unique index';
  end if;

  for unique_constraint in
    select constraint_row.conname
    from pg_constraint constraint_row
    where constraint_row.conrelid = 'public.dataset_charts'::regclass
      and constraint_row.contype = 'u'
      and cardinality(constraint_row.conkey) = 2
      and (
        select count(*)
        from unnest(constraint_row.conkey) as column_numbers(attnum)
        join pg_attribute column_info
          on column_info.attrelid = constraint_row.conrelid
          and column_info.attnum = column_numbers.attnum
        where column_info.attname in ('department', 'dataset_name')
      ) = 2
  loop
    execute format(
      'alter table public.dataset_charts drop constraint %I',
      unique_constraint.conname
    );
  end loop;

  for unique_index in
    select index_namespace.nspname as schema_name, index_relation.relname as index_name
    from pg_index index_row
    join pg_class index_relation on index_relation.oid = index_row.indexrelid
    join pg_namespace index_namespace on index_namespace.oid = index_relation.relnamespace
    where index_row.indrelid = 'public.dataset_charts'::regclass
      and index_row.indisunique
      and not index_row.indisprimary
      and index_row.indnkeyatts = 2
      and index_row.indpred is null
      and index_row.indexprs is null
      and (
        (
          index_row.indkey[0] = (
            select attnum from pg_attribute
            where attrelid = 'public.dataset_charts'::regclass and attname = 'department'
          )
          and index_row.indkey[1] = (
            select attnum from pg_attribute
            where attrelid = 'public.dataset_charts'::regclass and attname = 'dataset_name'
          )
        )
        or (
          index_row.indkey[0] = (
            select attnum from pg_attribute
            where attrelid = 'public.dataset_charts'::regclass and attname = 'dataset_name'
          )
          and index_row.indkey[1] = (
            select attnum from pg_attribute
            where attrelid = 'public.dataset_charts'::regclass and attname = 'department'
          )
        )
      )
      and not exists (
        select 1
        from pg_constraint constraint_row
        where constraint_row.conindid = index_row.indexrelid
      )
  loop
    execute format('drop index %I.%I', unique_index.schema_name, unique_index.index_name);
  end loop;

  if exists (
    select 1
    from pg_index index_row
    where index_row.indrelid = 'public.dataset_charts'::regclass
      and index_row.indisunique
      and index_row.indnkeyatts = 2
      and (
        (
          index_row.indkey[0] = department_attnum
          and index_row.indkey[1] = dataset_name_attnum
        )
        or (
          index_row.indkey[0] = dataset_name_attnum
          and index_row.indkey[1] = department_attnum
        )
      )
  ) then
    raise exception 'A unique key on department and dataset_name remains; inspect primary or partial indexes before retrying';
  end if;
end;
$$;

create index if not exists dataset_charts_department_dataset_name_idx
  on public.dataset_charts (department, dataset_name);
