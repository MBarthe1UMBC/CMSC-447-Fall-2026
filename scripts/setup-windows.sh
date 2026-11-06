#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
DEFAULT_PROJECT_REF="nanglbgxcsotclkmzjey"

cd "$PROJECT_ROOT"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js 20.19+ (or 22.12+) and npm are required." >&2
  case "$(uname -s)" in
    MINGW*|MSYS*|CYGWIN*)
      echo "In PowerShell, run: winget install --id OpenJS.NodeJS.LTS --exact" >&2
      ;;
    Darwin)
      echo "In Terminal, run: brew install node" >&2
      ;;
    Linux*)
      if grep -qi microsoft /proc/version 2>/dev/null; then
        echo "In PowerShell, run: winget.exe install --id OpenJS.NodeJS.LTS --exact" >&2
        echo "Then close and reopen your WSL terminal." >&2
      else
        echo "Install a supported Node.js version from https://nodejs.org/en/download" >&2
      fi
      ;;
    *)
      echo "Install a supported Node.js version from https://nodejs.org/en/download" >&2
      ;;
  esac
  echo "After installation, open a new terminal and run this setup script again." >&2
  exit 1
fi

node --input-type=module -e '
const [major, minor, patch] = process.versions.node.split(".").map(Number)
const supported =
  (major === 20 && minor >= 19) ||
  (major === 22 && minor >= 12) ||
  major > 22
if (!supported) {
  console.error(`Unsupported Node.js version ${process.versions.node}. Use 20.19+ or 22.12+.`)
  process.exit(1)
}
'

echo "Installing project dependencies from package-lock.json..."
npm ci

echo
echo "Sign in to Supabase when prompted."
echo "Use your own Supabase personal access token; do not enter an anon or service-role key."
echo "Create a token at https://supabase.com/dashboard/account/tokens if you need one."
npx supabase login

read -r -p "Supabase project ref [$DEFAULT_PROJECT_REF]: " entered_project_ref
PROJECT_REF="${entered_project_ref:-$DEFAULT_PROJECT_REF}"

if [[ ! "$PROJECT_REF" =~ ^[a-z0-9]{20}$ ]]; then
  echo "Invalid project ref. It should be the 20-character project ref from the Supabase project URL." >&2
  exit 1
fi

echo "Retrieving the project's public API key..."
npx supabase projects api-keys \
  --project-ref "$PROJECT_REF" \
  --output json |
  node "$PROJECT_ROOT/scripts/write-supabase-env.mjs" "$PROJECT_REF"

echo
echo "Setup complete. Start the app with: npm run dev"
