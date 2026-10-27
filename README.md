This is our project for CMSC 447 Fall 2026
We are team 5, composed of Michael Barthel, Michael Carr, and Ayoub Sabri

## Windows 11 setup

Install Node.js 20.19+ or 22.12+, then open the repository in Git Bash or WSL and run:

```bash
bash scripts/setup-windows.sh
```

The script installs the locked npm dependencies, prompts you to authenticate with your own Supabase account, and writes the project's URL and public anon/publishable key to your local `.env`. If prompted, create a personal access token in [Supabase account settings](https://supabase.com/dashboard/account/tokens). You must have access to the Supabase project. The `.env` file is ignored by Git. Never enter or share a Supabase secret/service-role key.
