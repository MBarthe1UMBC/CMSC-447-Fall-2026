import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { getCurrentUserAccess, isDepartmentAdmin } from '../../supabase-functions.js/user-login/userHelper';
import { supabase } from '../../supabase-functions.js/user-login/supabaseClient';

function ProtectedRoute({ children, adminOnly = false }) {
  const [access, setAccess] = useState({ status: 'checking', message: '' });

  useEffect(() => {
    let isMounted = true;

    const checkAccess = async () => {
      try {
        const { user, profile } = await getCurrentUserAccess();
        if (!isMounted) return;

        if (!user) {
          setAccess({ status: 'signed-out', message: '' });
        } else if (!profile) {
          setAccess({ status: 'pending', message: '' });
        } else if (adminOnly && !isDepartmentAdmin(profile.assigned_role)) {
          setAccess({ status: 'unauthorized', message: '' });
        } else {
          setAccess({ status: 'allowed', message: '' });
        }
      } catch (error) {
        if (isMounted) {
          setAccess({
            status: 'error',
            message: error instanceof Error ? error.message : 'Unable to verify account access.',
          });
        }
      }
    };

    checkAccess();

    return () => {
      isMounted = false;
    };
  }, [adminOnly]);

  if (access.status === 'checking') {
    return <main style={{ padding: '32px', fontFamily: 'sans-serif' }}>Checking account access...</main>;
  }

  if (access.status === 'signed-out') {
    return <Navigate to="/" replace state={{ message: 'Please log in to continue.' }} />;
  }

  if (access.status === 'allowed') {
    return children;
  }

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAccess({ status: 'error', message: `Unable to sign out: ${error.message}` });
      return;
    }
    setAccess({ status: 'signed-out', message: '' });
  };

  return (
    <main style={{ maxWidth: '560px', margin: '72px auto', padding: '24px', fontFamily: 'sans-serif' }}>
      <h1>{access.status === 'pending' ? 'Approval pending' : 'Access unavailable'}</h1>
      {access.status === 'pending' && (
        <p>Your account is awaiting department approval. You can sign in again after your request is approved.</p>
      )}
      {access.status === 'unauthorized' && (
        <p>This page is only available to department administrators.</p>
      )}
      {access.status === 'error' && <p role="alert" style={{ color: '#b91c1c' }}>{access.message}</p>}
      <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
        <Link to="/">Return to login</Link>
        {access.status !== 'error' && (
          <button type="button" onClick={handleSignOut}>Sign out</button>
        )}
      </div>
    </main>
  );
}

export default ProtectedRoute;
