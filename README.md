This is our project for CMSC 447 Fall 2026
We are team 5, composed of Michael Barthel, Michael Carr, and Ayoub Sabri

## Windows 11 setup

Open the repository in Git Bash or WSL and run:

```bash
bash scripts/setup-windows.sh
```

The script requires Node.js 20.19+ or 22.12+ and npm. If they are missing, it prints an installation command for your platform; install Node.js, open a new terminal, and run the script again. It then installs the locked npm dependencies, prompts you to authenticate with your own Supabase account, and writes the project's URL and public anon/publishable key to your local `.env`. If prompted, create a personal access token in [Supabase account settings](https://supabase.com/dashboard/account/tokens). You must have access to the Supabase project. The `.env` file is ignored by Git. Never enter or share a Supabase secret/service-role key.

See [scripts/DEPENDENCIES.md](scripts/DEPENDENCIES.md) for the full dependency list and manual installation details.
