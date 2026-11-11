grant delete on public.dataset_charts to authenticated;

create policy "Department users can delete chart configs"
on public.dataset_charts for delete to authenticated
using (
  exists (
    select 1
    from public."User Database" u
    where lower(u.email) = lower((select auth.jwt() ->> 'email'))
      and u.department = dataset_charts.department
  )
);
