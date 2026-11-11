import {
  chmodSync,
  existsSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'

const projectRef = process.argv[2]
if (!projectRef || !/^[a-z0-9]{20}$/.test(projectRef)) {
  console.error('A valid 20-character Supabase project ref is required.')
  process.exit(1)
}

let response
try {
  response = JSON.parse(readFileSync(0, 'utf8'))
} catch {
  console.error('Could not parse Supabase CLI output as JSON.')
  process.exit(1)
}

const publicKeys = []

function visit(value, label = '') {
  if (Array.isArray(value)) {
    for (const item of value) visit(item, label)
    return
  }

  if (typeof value === 'string') {
    if (/secret|service[_ -]?role/i.test(label)) return
    if (value.startsWith('sb_publishable_')) publicKeys.push(value)
    if (
      value.startsWith('eyJ') &&
      /(^|[\s_-])anon($|[\s_-])/i.test(label)
    ) {
      publicKeys.push(value)
    }
    return
  }
  if (!value || typeof value !== 'object') return

  const metadata = [
    value.name,
    value.type,
    value.key_name,
    value.keyName,
    value.key_type,
    value.keyType,
  ]
    .filter((item) => typeof item === 'string')
    .join(' ')
  const objectLabel = `${label} ${metadata}`
  if (/secret|service[_ -]?role/i.test(objectLabel)) return

  for (const [field, child] of Object.entries(value)) {
    visit(child, `${objectLabel} ${field}`)
  }
}

visit(response)

const isValidPublishableKey = (key) =>
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(key)
const isValidLegacyAnonKey = (key) =>
  /^eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)
const publicKey =
  publicKeys.find(isValidPublishableKey) ??
  publicKeys.find(isValidLegacyAnonKey)

if (!publicKey) {
  console.error(
    'No publishable or legacy anon key was found. Check your project access and API-key read permissions.',
  )
  process.exit(1)
}

const envPath = resolve(process.cwd(), '.env')
const envUrl = `https://${projectRef}.supabase.co`
const existingLines = existsSync(envPath)
  ? readFileSync(envPath, 'utf8').split(/\r?\n/)
  : []
const preservedLines = existingLines.filter(
  (line) => !/^\s*(?:export\s+)?VITE_SUPABASE_(?:URL|ANON_KEY)\s*=/.test(line),
)
const envContents = [
  ...preservedLines,
  `VITE_SUPABASE_URL=${envUrl}`,
  `VITE_SUPABASE_ANON_KEY=${publicKey}`,
]
  .filter((line, index, lines) => line !== '' || index < lines.length - 2)
  .join('\n')
  .concat('\n')
const tempPath = `${envPath}.${randomUUID()}.tmp`

try {
  writeFileSync(tempPath, envContents, { flag: 'wx', mode: 0o600 })
  chmodSync(tempPath, 0o600)
  renameSync(tempPath, envPath)
} catch (error) {
  if (existsSync(tempPath)) unlinkSync(tempPath)
  console.error(`Could not write .env: ${error.message}`)
  process.exit(1)
}

console.log('Saved the project URL and public anon/publishable key to .env.')
