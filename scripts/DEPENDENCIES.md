If you want to run the script on windows, you must install
Git / Git Bash:
winget install --id Git.Git --exact


## 1. Install Node.js and npm

Open PowerShell and install the Node.js LTS release:

```powershell
winget install --id OpenJS.NodeJS.LTS --exact
```

The project requires Node.js 20.19+ or 22.12+ (newer major versions are also
supported). npm is included with Node.js. Close and reopen PowerShell, then
check the installed versions:

```powershell
node --version
npm --version
```

## 2. Install the project packages

Open PowerShell in the repository's root folder (the folder containing
`package.json` and `package-lock.json`), then run:

```powershell
npm ci
```

This installs the exact locked versions of all required and development
packages, including React, Vite, and the Supabase CLI. There is no need to
install those packages individually.

## 3. Configure the Supabase connection

Get the .env file with  Supabase project URL and public anon/publishable key from the shared drive.

Save the file as `.env` in the repository root.

## 4. Start the app

From the repository root, run:

```powershell
npm run dev
```
