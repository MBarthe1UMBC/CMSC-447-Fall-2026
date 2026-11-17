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






