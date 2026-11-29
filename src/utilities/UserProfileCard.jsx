import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getLoggedInUserInfo, isDepartmentAdmin } from '../../supabase-functions.js/user-login/userHelper';

function UserProfileCard() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        const userInfo = await getLoggedInUserInfo();
        if (isMounted) {
          setProfile(userInfo);
        }
      } catch (error) {
        console.error('Unable to load the signed-in user profile:', error);
        if (isMounted) {
          setProfileError(error instanceof Error ? error.message : 'An unexpected error occurred.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const unavailable = isLoading ? 'Loading...' : 'Unavailable';

  return (
    <div style={{ width: 'min(100%, 280px)' }}>
      <aside
        aria-label="Signed-in user profile"
        style={{
          boxSizing: 'border-box',
          width: '100%',
          padding: '12px 16px',
          backgroundColor: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.1)',
          color: '#0f172a',
          textAlign: 'left',
        }}
      >
        <p style={{ margin: 0, fontSize: '16px', fontWeight: '600' }}>
          {profile?.name || (isLoading ? 'Loading profile...' : 'Profile unavailable')}
        </p>
        <p style={{ margin: '6px 0 0', color: '#475569', fontSize: '13px' }}>
          <span style={{ fontWeight: '600' }}>Role:</span> {profile?.assigned_role || unavailable}
        </p>
        <p style={{ margin: '2px 0 0', color: '#475569', fontSize: '13px' }}>
          <span style={{ fontWeight: '600' }}>Department:</span> {profile?.department || unavailable}
        </p>
        {profileError && (
          <p role="alert" style={{ margin: '8px 0 0', color: '#b91c1c', fontSize: '12px' }}>
            {profileError}
          </p>
        )}
      </aside>
      {isDepartmentAdmin(profile?.assigned_role) && pathname !== '/dashboard/users' && (
        <button
          type="button"
          title="Manage access permissions for users or approve new sign ups"
          onClick={() => navigate('/dashboard/users')}
          style={{
            width: '100%',
            marginTop: '8px',
            padding: '10px 14px',
            backgroundColor: '#0f766e',
            color: '#ffffff',
            border: 0,
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Manage users
        </button>
      )}
    </div>
  );
}

export default UserProfileCard;
