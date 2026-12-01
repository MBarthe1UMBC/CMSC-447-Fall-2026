import { supabase } from './supabaseClient';

export async function getPendingRegistrationRequests() {
  const { data, error } = await supabase
    .from('User Registration Requests')
    .select('id, email, name, department, requested_role, status, created_at')
    .in('status', ['pending', 'declining'])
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

export async function declineRegistrationRequest(requestId) {
  const { error } = await supabase.functions.invoke('decline-user-registration', {
    body: { requestId },
  });

  if (error) {
    let message = error.message;
    if (error.context instanceof Response) {
      const details = await error.context.clone().json().catch(() => null);
      if (typeof details?.error === 'string') {
        message = details.error;
      }
    }
    throw new Error(`Could not decline registration request: ${message}`);
  }
}
