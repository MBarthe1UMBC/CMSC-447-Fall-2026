import { supabase } from './supabaseClient';

export async function getPendingRegistrationRequests() {
  const { data, error } = await supabase
    .from('User Registration Requests')
    .select('id, email, name, department, requested_role, created_at')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Could not load registration requests: ${error.message}`);
  }

  return data;
}

export async function approveRegistrationRequest(requestId) {
  const { error } = await supabase.rpc('approve_user_registration', {
    p_request_id: requestId,
  });

  if (error) {
    throw new Error(`Could not approve registration request: ${error.message}`);
  }
}
