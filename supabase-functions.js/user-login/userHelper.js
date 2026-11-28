import { supabase } from './supabaseClient'; 

export async function getCurrentUserAccess() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(`Could not verify the signed-in user: ${authError.message}`);
  }

  if (!user?.email) {
    return { user: null, profile: null };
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

  return { user, profile: data };
}

export async function getLoggedInUserInfo() {
  const { user, profile } = await getCurrentUserAccess();

  if (!user) {
    throw new Error('No signed-in user email is available.');
  }

  if (!profile) {
    throw new Error(
      `No approved profile was found for ${user.email}. The registration may still be awaiting department approval.`,
    );
  }

  return profile;
}

export function isDepartmentAdmin(role) {
  return role?.trim().toLowerCase() === 'admin';
}