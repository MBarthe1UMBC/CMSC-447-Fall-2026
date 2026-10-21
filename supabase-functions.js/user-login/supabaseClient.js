//create link between supabase & react.js frontend
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://nanglbgxcsotclkmzjey.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5hbmdsYmd4Y3NvdGNsa216amV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyNDMyMzMsImV4cCI6MjEwNjgxOTIzM30.83r79UOwbmNud4sOz6vM51B_Xf0aDoChaLAwPEfwEsE'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)