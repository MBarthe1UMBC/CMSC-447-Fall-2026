import { supabase } from './supabaseClient'; 

export async function getLoggedInUserInfo() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(`Could not verify the signed-in user: ${authError.message}`);
  }

  if (!user?.email) {
    throw new Error('No signed-in user email is available.');
  }

  const emailPattern = user.email.trim().replace(/[\\%_]/g, '\\$&');
  const { data, error } = await supabase
    .from('User Database')
    .select('department, email, name, assigned_role')
    .ilike('email', emailPattern)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not query the User Database table: ${error.message}`);
  }

  if (!data) {
    throw new Error(
      `No visible User Database row matched ${user.email}. Check the email value and ensure row-level security allows signed-in users to read their own row.`,
    );
  }

  return data;
}