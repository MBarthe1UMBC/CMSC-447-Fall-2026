This is our project for CMSC 447 Fall 2026
We are team 5, composed of Michael Barthel, Michael Carr, and Ayoub Sabri

## Windows 11 setup

Open the repository in Git Bash or WSL and run:

```bash
bash scripts/setup-windows.sh
```

The script requires Node.js 20.19+ or 22.12+ and npm. If they are missing, it prints an installation command for your platform; install Node.js, open a new terminal, and run the script again. It then installs the locked npm dependencies, prompts you to authenticate with your own Supabase account, and writes the project's URL and public anon/publishable key to your local `.env`. If prompted, create a personal access token in [Supabase account settings](https://supabase.com/dashboard/account/tokens). You must have access to the Supabase project. The `.env` file is ignored by Git. Never enter or share a Supabase secret/service-role key.

See [scripts/DEPENDENCIES.md](scripts/DEPENDENCIES.md) for the full dependency list and manual installation details.

## Account requests and department approval

To enable public account requests and the department-admin review screen, run
[`supabase-functions.js/user-login/registrationRequests.sql`](supabase-functions.js/user-login/registrationRequests.sql)
in the Supabase SQL Editor. The script expects `public."User Database"` to have
`email`, `name`, `department`, and `assigned_role` columns. It creates a
registration-request table, signup trigger, row-level security policies, and a
department-scoped approval and decline-claim functions.

At least one administrator per department must already have a row in
`"User Database"` with the matching department and an `assigned_role` of
`admin`. New signups may request any role, including `admin`, but they cannot
grant themselves that role; a current administrator must approve the request.

To enable request declines, link the Supabase CLI to the project and deploy the
server-side function:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase functions deploy decline-user-registration
```

The function uses Supabase's server-side service-role environment variable to
remove a declined pending Auth user. The related request is deleted through its
`ON DELETE CASCADE` foreign key, freeing the email for a new request. Never put
the service-role key in the browser or Vite `.env`.

Supabase Auth may require access to the inbox when email confirmation is
enabled. To allow addresses that cannot receive email, disable email
confirmation in the Supabase Auth settings. Supabase may also reject example
or test email domains independently of the confirmation setting.
