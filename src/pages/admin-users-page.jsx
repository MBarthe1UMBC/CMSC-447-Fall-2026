import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import UserProfileCard from '../utilities/UserProfileCard';
import UserRequestsPage from './user-requests-page';
import { getLoggedInUserInfo } from '../../supabase-functions.js/user-login/userHelper';
import { getDepartmentDatasetTableNames } from '../../supabase-functions.js/office-database-calls/officeDatabaseRead';
import {
  DATASET_PERMISSION_FIELDS,
  getDepartmentDatasetPermissionRows,
  getDepartmentUsers,
  saveDepartmentDatasetPermissions,
} from '../../supabase-functions.js/office-database-calls/datasetPermissions';

const permissionLabels = {
  can_view: 'View',
  can_add: 'Add rows / upload CSV',
  can_edit: 'Edit rows',
  can_delete: 'Delete rows',
  can_manage_charts: 'Manage charts',
  can_create_reports: 'Create reports',
};

function createPermissionMap(datasetNames, userEmail, rows) {
  const userRows = rows.filter(
    (row) => row.user_email === userEmail?.trim().toLowerCase(),
  );
  const permissionsByTable = Object.fromEntries(
    userRows.map((row) => [
      row.dataset_table,
      Object.fromEntries(
        DATASET_PERMISSION_FIELDS.map((field) => [field, Boolean(row[field])]),
      ),
    ]),
  );

  return Object.fromEntries(datasetNames.map((datasetName) => [
    datasetName,
    permissionsByTable[datasetName] ?? Object.fromEntries(
      DATASET_PERMISSION_FIELDS.map((field) => [field, false]),
    ),
  ]));
}

function AdminUsersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeView = searchParams.get('view') === 'requests' ? 'requests' : 'permissions';
  const [profile, setProfile] = useState(null);
  const [users, setUsers] = useState([]);
  const [datasetNames, setDatasetNames] = useState([]);
  const [permissionRows, setPermissionRows] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState('');
  const [permissionDraft, setPermissionDraft] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadPermissionsPage = async () => {
      try {
        const currentProfile = await getLoggedInUserInfo();
        if (isMounted) {
          setProfile(currentProfile);
        }

        if (currentProfile.assigned_role?.trim().toLowerCase() !== 'admin') {
          throw new Error('Only department admins can manage dataset permissions.');
        }

        const [departmentUsers, datasetTables, storedPermissions] = await Promise.all([
          getDepartmentUsers(),
          getDepartmentDatasetTableNames(),
          getDepartmentDatasetPermissionRows(currentProfile.department),
        ]);
        const names = datasetTables.map(({ table_name: tableName }) => tableName);
        const selectedUser = departmentUsers[0] ?? null;

        if (isMounted) {
          setUsers(departmentUsers);
          setDatasetNames(names);
          setPermissionRows(storedPermissions);
          setSelectedEmail(selectedUser?.email?.trim().toLowerCase() ?? '');
          setPermissionDraft(createPermissionMap(
            names,
            selectedUser?.email,
            storedPermissions,
          ));
        }
      } catch (error) {
        console.error('Unable to load department permissions:', error);
        if (isMounted) {
          setPageError(error instanceof Error ? error.message : 'Unable to load department permissions.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadPermissionsPage();
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedUser = users.find(
    (user) => user.email?.trim().toLowerCase() === selectedEmail,
  );
  const isSelectedUserAdmin = selectedUser?.assigned_role?.trim().toLowerCase() === 'admin';
  const hasChanges = useMemo(() => {
    if (!selectedUser || isSelectedUserAdmin) {
      return false;
    }

    const savedMap = createPermissionMap(datasetNames, selectedEmail, permissionRows);
    return datasetNames.some((datasetName) => DATASET_PERMISSION_FIELDS.some(
      (field) => Boolean(permissionDraft[datasetName]?.[field])
        !== Boolean(savedMap[datasetName]?.[field]),
    ));
  }, [datasetNames, isSelectedUserAdmin, permissionDraft, permissionRows, selectedEmail, selectedUser]);

  const handleUserChange = (event) => {
    const nextEmail = event.target.value;
    const nextUser = users.find(
      (user) => user.email?.trim().toLowerCase() === nextEmail,
    );
    setSelectedEmail(nextEmail);
    setPermissionDraft(createPermissionMap(datasetNames, nextUser?.email, permissionRows));
    setSaveMessage('');
  };

  const handlePermissionChange = (datasetName, field, checked) => {
    setPermissionDraft((current) => ({
      ...current,
      [datasetName]: {
        ...current[datasetName],
        ...(field === 'can_view' && !checked
          ? Object.fromEntries(DATASET_PERMISSION_FIELDS.map((permissionField) => [
            permissionField,
            false,
          ]))
          : {}),
        [field]: checked,
      },
    }));
    setSaveMessage('');
  };

  const handleSave = async () => {
    if (!selectedUser || isSelectedUserAdmin) {
      return;
    }

    setIsSaving(true);
    setPageError('');
    setSaveMessage('');
    try {
      await saveDepartmentDatasetPermissions(selectedUser, datasetNames, permissionDraft);
      setPermissionRows((currentRows) => [
        ...currentRows.filter(
          (row) => row.user_email !== selectedEmail
            || !datasetNames.includes(row.dataset_table),
        ),
        ...datasetNames.map((datasetName) => ({
          user_email: selectedEmail,
          department: selectedUser.department,
          dataset_table: datasetName,
          ...permissionDraft[datasetName],
        })),
      ]);
      setSaveMessage('Permissions saved.');
    } catch (error) {
      console.error('Unable to save dataset permissions:', error);
      setPageError(error instanceof Error ? error.message : 'Unable to save dataset permissions.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main style={{
      width: '100vw',
      minHeight: '100vh',
      boxSizing: 'border-box',
      marginLeft: 'calc(50% - 50vw)',
      padding: '28px',
      backgroundColor: '#f8fafc',
      textAlign: 'left',
    }}>
      <div style={{ width: '100%', margin: 0 }}>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          style={{ marginBottom: '18px', padding: '9px 14px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
        >
          Back to dashboard
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 400px', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', columnGap: '24px', rowGap: '12px', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, color: '#0f172a' }}>Manage department users</h1>
              <a
                href="mailto:?subject=Invite%20to%20join%20the%20dashboard"
                style={{
                  display: 'inline-block',
                  padding: '10px 14px',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  borderRadius: '6px',
                  textDecoration: 'none',
                  fontWeight: 600,
                }}
              >
                Invite user
              </a>
            </div>
            <p style={{ marginTop: '12px', color: '#475569' }}>
              Manage permissions and registration requests for {profile?.department || 'your department'}.
            </p>
          </div>
          <UserProfileCard />
        </div>

        <div
          role="tablist"
          aria-label="User management sections"
          style={{ display: 'flex', gap: '8px', marginTop: '8px', borderBottom: '1px solid #cbd5e1' }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'permissions'}
            onClick={() => setSearchParams({ view: 'permissions' })}
            style={{
              padding: '10px 14px',
              border: 0,
              borderBottom: activeView === 'permissions' ? '3px solid #2563eb' : '3px solid transparent',
              backgroundColor: 'transparent',
              color: activeView === 'permissions' ? '#1d4ed8' : '#475569',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            Dataset permissions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'requests'}
            onClick={() => setSearchParams({ view: 'requests' })}
            style={{
              padding: '10px 14px',
              border: 0,
              borderBottom: activeView === 'requests' ? '3px solid #2563eb' : '3px solid transparent',
              backgroundColor: 'transparent',
              color: activeView === 'requests' ? '#1d4ed8' : '#475569',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            Registration requests
          </button>
        </div>

        {activeView === 'permissions' && (
          <div role="tabpanel">
            {isLoading && <p>Loading users and permissions...</p>}
            {pageError && <p role="alert" style={{ color: '#b91c1c' }}>{pageError}</p>}

            {!isLoading && !pageError && (
              <>
            <section style={{ margin: '20px 0', padding: '16px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
              <label htmlFor="permission-user" style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                Select a user
              </label>
              <select
                id="permission-user"
                value={selectedEmail}
                onChange={handleUserChange}
                style={{ minWidth: 'min(100%, 360px)', padding: '9px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
              >
                {users.map((user) => (
                  <option key={user.email} value={user.email.trim().toLowerCase()}>
                    {user.name || user.email} — {user.assigned_role || 'No role'}
                  </option>
                ))}
              </select>
              {isSelectedUserAdmin && (
                <p style={{ marginBottom: 0, color: '#475569' }}>
                  Admins automatically have all permissions in their department.
                </p>
              )}
            </section>

            {datasetNames.length === 0 ? (
              <p>No datasets are available to configure.</p>
            ) : (
              <div style={{ overflowX: 'auto', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
                <table style={{ width: '100%', minWidth: '950px', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr>
                      <th scope="col" style={{ padding: '12px', borderBottom: '1px solid #cbd5e1' }}>Dataset</th>
                      {DATASET_PERMISSION_FIELDS.map((field) => (
                        <th key={field} scope="col" style={{ padding: '12px 8px', borderBottom: '1px solid #cbd5e1', fontSize: '13px' }}>
                          {permissionLabels[field]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {datasetNames.map((datasetName) => (
                      <tr key={datasetName}>
                        <th scope="row" style={{ padding: '12px', borderBottom: '1px solid #e2e8f0', fontWeight: 500 }}>
                          {datasetName.replace(`[${profile?.department}] `, '')}
                        </th>
                        {DATASET_PERMISSION_FIELDS.map((field) => (
                          <td key={field} style={{ padding: '12px 8px', borderBottom: '1px solid #e2e8f0', textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              aria-label={`${permissionLabels[field]}: ${datasetName}`}
                              checked={isSelectedUserAdmin || Boolean(permissionDraft[datasetName]?.[field])}
                              disabled={
                                !selectedUser
                                || isSelectedUserAdmin
                                || (field !== 'can_view' && !permissionDraft[datasetName]?.can_view)
                              }
                              onChange={(event) => handlePermissionChange(
                                datasetName,
                                field,
                                event.target.checked,
                              )}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '16px' }}>
              <button
                type="button"
                onClick={handleSave}
                disabled={!hasChanges || isSaving || isSelectedUserAdmin}
                style={{ padding: '10px 16px', backgroundColor: hasChanges ? '#2563eb' : '#94a3b8', color: '#ffffff', border: 0, borderRadius: '6px', cursor: hasChanges && !isSaving ? 'pointer' : 'not-allowed', fontWeight: 600 }}
              >
                {isSaving ? 'Saving...' : 'Save permissions'}
              </button>
              {saveMessage && <span role="status" style={{ color: '#15803d' }}>{saveMessage}</span>}
            </div>
              </>
            )}
          </div>
        )}

        {activeView === 'requests' && (
          <div role="tabpanel" style={{ marginTop: '20px' }}>
            <UserRequestsPage embedded />
          </div>
        )}
      </div>
    </main>
  );
}

export default AdminUsersPage;
