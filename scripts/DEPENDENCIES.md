# Install project dependencies manually on Windows

These steps install the project's dependencies without running `setup-windows.sh`.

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

To run the app, create a file named `.env` in the repository root with the
project's URL and public anon/publishable key. Get these values from the
Supabase project dashboard:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
```

Replace the example values with the project's values. Do not use a secret or
service-role key. Keep `.env` local; it is ignored by Git.

## 4. Start the app

From the repository root, run:

```powershell
npm run dev
```
