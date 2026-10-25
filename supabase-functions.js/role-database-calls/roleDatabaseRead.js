import { supabase } from '../user-login/supabaseClient.js'
import { createClient } from '@supabase/supabase-js'

//const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)

// 1. Get the role of the person currently logged into the app session
export async function getCurrentUserRole() {
  // Get the currently logged-in user from Supabase Auth
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    console.error('No active user session found');
    return null;
  }

  // Query your database for this specific user's assigned role
  const { data, error } = await supabase
    .from('User Profiles') 
    .select('role')
    .eq('user_id', user.id)
    .single();

  if (error) {
    console.error('Could not get user role from database:', error.message);
    return null;
  }
  
  return data?.role;
}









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
