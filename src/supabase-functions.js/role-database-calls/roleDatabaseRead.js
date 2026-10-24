import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)

export async function getRole(roleName) {
  const { data, error } = await supabase
    .from('Role Database')
    .select('*')
    .eq('name', roleName)
    .single()

  if (error) {
    console.error('could not get role:', error.message)
    return null
  }
  return data
}

export async function getAllRoles() {
  const { data, error } = await supabase
    .from('Role Database')
    .select('*')
    .order('id')

  if (error) {
    console.error('could not get roles:', error.message)
    return []
  }
  return data
}

// test, have to log in first or the table wont return anything
async function test() {
  const { error } = await supabase.auth.signInWithPassword({
    email: process.env.TEST_EMAIL,
    password: process.env.TEST_PASSWORD,
  })

  if (error) {
    console.error('login failed:', error.message)
    return
  }

  console.log(await getAllRoles())
  console.log(await getRole('data analyst'))
}

test()
