import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  approveRegistrationRequest,
  declineRegistrationRequest,
  getPendingRegistrationRequests,
} from '../../supabase-functions.js/user-login/registrationRequests';
import { supabase } from '../../supabase-functions.js/user-login/supabaseClient';

function UserRequestsPage({ embedded = false }) {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [approvingId, setApprovingId] = useState('');
  const [decliningId, setDecliningId] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    getPendingRegistrationRequests()
      .then((loadedRequests) => {
        if (isMounted) setRequests(loadedRequests);
      })
      .catch((error) => {
        if (isMounted) {
          setLoadError(error instanceof Error ? error.message : 'Unable to load registration requests.');
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleApprove = async (request) => {
    setApprovingId(request.id);
    setActionError('');
    try {
      await approveRegistrationRequest(request.id);
      setRequests((currentRequests) => currentRequests.filter((item) => item.id !== request.id));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to approve registration request.');
    } finally {
      setApprovingId('');
    }
  };

  const handleDecline = async (request) => {
    const confirmation = request.status === 'declining'
      ? `Retry declining ${request.email}? Their pending account and request will be removed with no decline history, so they can apply again.`
      : `Decline ${request.email}? Their pending account and request will be removed with no decline history, so they can apply again.`;
    if (!window.confirm(confirmation)) {
      return;
    }

    setDecliningId(request.id);
    setActionError('');
    try {
      await declineRegistrationRequest(request.id);
      setRequests((currentRequests) => currentRequests.filter((item) => item.id !== request.id));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to decline registration request.');
    } finally {
      setDecliningId('');
    }
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setActionError(`Unable to sign out: ${error.message}`);
      return;
    }
    navigate('/');
  };

  return (
    <main
      style={embedded
        ? { fontFamily: 'sans-serif' }
        : { maxWidth: '1000px', margin: '32px auto', padding: '0 20px', fontFamily: 'sans-serif' }}
    >
      {!embedded && (
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
          <div>
            <h1>Department registration requests</h1>
            <p>Review account requests for your department and approve or decline them.</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <Link to="/dashboard">Dashboard</Link>
            <button type="button" onClick={handleLogout}>Log out</button>
          </div>
        </header>
      )}

      {loadError && <p role="alert" style={{ color: '#b91c1c' }}>{loadError}</p>}
      {actionError && <p role="alert" style={{ color: '#b91c1c' }}>{actionError}</p>}
      {isLoading ? (
        <p>Loading requests...</p>
      ) : requests.length === 0 ? (
        <p>No pending requests for your department.</p>
      ) : (
        <div style={{ display: 'grid', gap: '12px', marginTop: '24px' }}>
          {requests.map((request) => (
            <article
              key={request.id}
              style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '16px' }}
            >
              <h2 style={{ marginTop: 0 }}>{request.name}</h2>
              <p><strong>Email:</strong> {request.email}</p>
              <p><strong>Requested role:</strong> {request.requested_role}</p>
              <p><strong>Department:</strong> {request.department}</p>
              <p><strong>Submitted:</strong> {new Date(request.created_at).toLocaleString()}</p>
              {request.status === 'declining' && (
                <p role="status">A decline was interrupted. You can retry it below.</p>
              )}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleApprove(request)}
                  disabled={request.status !== 'pending' || Boolean(approvingId || decliningId)}
                >
                  {approvingId === request.id ? 'Approving...' : 'Approve'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDecline(request)}
                  disabled={Boolean(approvingId || decliningId)}
                  style={{ color: '#b91c1c' }}
                >
                  {decliningId === request.id
                    ? 'Declining...'
                    : request.status === 'declining' ? 'Retry decline' : 'Decline'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default UserRequestsPage;
