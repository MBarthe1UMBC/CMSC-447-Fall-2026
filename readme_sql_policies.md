To use the databases from supabase the following policies must be followed.

The table of the dataset must be named:

```text
    [department] Table Name
```

With the user's intended department  added in front with brackets.

In example with a department named "test_dept1" and department named "office database":


The following RLS policies need to be added to supabase:

To allow the table to be accesed in supabase by a logged in user:

```sql
alter policy "users with test_dept1 can read office database"
on "public"."[test_dept1] Office Database"
to authenticated
using (

  (EXISTS ( SELECT 1   FROM "User Database" user_profile  WHERE ((lower(user_profile.email) = lower(( SELECT (auth.jwt  () ->> 'email'::text)))) AND (user_profile.department =   'test_dept1'::text))))

);
```

To allow a table to be edited by a user:

```sql
alter policy "test_dept1 users can update office database"
on "public"."[test_dept1] Office Database"
to authenticated
using (
789
(EXISTS ( SELECT 1 FROM "User Database" user_profile WHERE ((lower(user_profile.email) = lower(( SELECT (auth. jwt() ->> 'email'::text)))) AND (user_profile.department = 'test_dept1'::text))))

) with check (

(EXISTS ( SELECT 1 FROM "User Database" user_profile WHERE ((lower(user_profile.email) = lower(( SELECT (auth. jwt() ->> 'email'::text)))) AND (user_profile.department = 'test_dept1'::text))))

);
```

To allow a table to be appended by a user:
```sql
alter policy "test_dept1 users can insert office database"
on "public"."[test_dept1] Office Database"
to authenticated
with check (

(EXISTS ( SELECT 1 FROM "User Database" user_profile WHERE ((lower(user_profile.email) = lower(( SELECT (auth. jwt() ->> 'email'::text)))) AND (user_profile.department = 'test_dept1'::text))))

);
```

To allow a table row to be deleted by a user:

```sql

create policy "test_dept1 users can delete office database"
on "public"."[test_dept1] Office Database"
for delete
to authenticated
using (
  exists (
    select 1
    from "User Database" as user_profile
    where lower(user_profile.email) = lower(auth.jwt() ->> 'email')
      and user_profile.department = 'test_dept1'
  )
);
```

## Individual dataset permissions

For per-user permissions on each dataset, apply
[`datasetPermissions.sql`](./supabase-functions.js/office-database-calls/datasetPermissions.sql)
in the Supabase SQL editor before deploying the permission-aware application.
The migration keeps the existing department policies and adds restrictive RLS
policies, so the existing policies cannot grant access beyond the new permission
check.

The migration backfills current users with these starting permissions:

- All users in a department can view that department's datasets.
- Data analysts can edit and delete rows and manage charts.
- Department representatives can create reports.
- Department admins automatically have all access and can manage department
  permissions.

Adding rows (including CSV uploads) is initially denied to non-admin users until
an admin grants `can_add`. Those operations share the database INSERT policy, so
they intentionally use one permission. Missing permission records deny access.
All non-admin actions require `can_view` as well.

Permissions currently identify users by the normalized email in `User Database`,
matching the application's existing login lookup. When a new dataset is created
through the application, it calls `refresh_department_dataset_permissions()` to
apply dataset policies and initialize defaults. If a dataset table is created
outside the application, a department admin must call that function after
creation.





