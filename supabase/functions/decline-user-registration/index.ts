import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function escapeEmailPattern(email: string) {
  return email.trim().replace(/[\\%_]/g, '\\$&');
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error('Missing Supabase environment variables for decline function.');
    return jsonResponse(500, { error: 'The decline service is not configured.' });
  }

  const token = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return jsonResponse(401, { error: 'Sign in before declining a request.' });
  }

  let body: { requestId?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { error: 'A valid request ID is required.' });
  }

  const requestId = body?.requestId;
  if (
    typeof requestId !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)
  ) {
    return jsonResponse(400, { error: 'A valid request ID is required.' });
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: { user }, error: userError } = await userClient.auth.getUser(token);
  if (userError || !user?.email) {
    return jsonResponse(401, { error: 'Your session could not be verified.' });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const emailPattern = escapeEmailPattern(user.email);
  const { data: adminProfile, error: profileError } = await adminClient
    .from('User Database')
    .select('department, assigned_role')
    .ilike('email', emailPattern)
    .maybeSingle();

  if (profileError) {
    console.error('Could not load the declining admin profile:', profileError);
    return jsonResponse(500, { error: 'Could not verify department administrator access.' });
  }
  if (adminProfile?.assigned_role?.trim().toLowerCase() !== 'admin') {
    return jsonResponse(403, { error: 'Only department admins can decline requests.' });
  }

  const { data: authUserId, error: claimError } = await userClient.rpc(
    'claim_user_registration_decline',
    { p_request_id: requestId },
  );
  if (claimError || !authUserId) {
    console.error('Could not claim registration request for decline:', claimError);
    return jsonResponse(409, {
      error: claimError?.message ?? 'The registration request is no longer available.',
    });
  }

  const restoreRequest = async () => {
    const { error } = await userClient.rpc('restore_user_registration_decline', {
      p_request_id: requestId,
    });
    if (error) {
      console.error('Could not restore registration request after decline failed:', error);
    }
  };

  const { data: registration, error: requestError } = await adminClient
    .from('User Registration Requests')
    .select('auth_user_id, email')
    .eq('id', requestId)
    .maybeSingle();
  if (requestError || !registration || registration.auth_user_id !== authUserId) {
    console.error('Could not load the claimed registration request:', requestError);
    await restoreRequest();
    return jsonResponse(500, { error: 'Could not load the claimed registration request.' });
  }

  const targetEmailPattern = escapeEmailPattern(registration.email);
  const { data: existingProfile, error: targetProfileError } = await adminClient
    .from('User Database')
    .select('email')
    .ilike('email', targetEmailPattern)
    .maybeSingle();
  if (targetProfileError) {
    console.error('Could not verify the request has no approved profile:', targetProfileError);
    await restoreRequest();
    return jsonResponse(500, { error: 'Could not verify the registration status.' });
  }
  if (existingProfile) {
    await restoreRequest();
    return jsonResponse(409, { error: 'This email already has an approved account.' });
  }

  const { error: permissionCleanupError } = await adminClient
    .from('user_dataset_permissions')
    .delete()
    .eq('user_email', registration.email.trim().toLowerCase());
  if (permissionCleanupError) {
    console.error('Could not remove permissions for declined registration:', permissionCleanupError);
    await restoreRequest();
    return jsonResponse(500, { error: 'Could not clean up permissions for this request.' });
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(authUserId, false);
  if (deleteError) {
    console.error('Could not delete the declined pending account:', deleteError);
    await restoreRequest();
    return jsonResponse(500, { error: 'Could not remove the pending account.' });
  }

  return jsonResponse(200, { success: true });
});
