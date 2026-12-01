import { getLoggedInUserInfo } from '../user-login/userHelper';
import { supabase } from '../user-login/supabaseClient';

export const DATASET_PERMISSION_FIELDS = [
  'can_view',
  'can_add',
  'can_edit',
  'can_delete',
  'can_manage_charts',
  'can_create_reports',
];

const PERMISSION_COLUMNS = [
  'user_email',
  'department',
  'dataset_table',
  ...DATASET_PERMISSION_FIELDS,
].join(', ');

const emptyPermissions = () => Object.fromEntries(
  DATASET_PERMISSION_FIELDS.map((field) => [field, false]),
);

export async function getDatasetPermissionMap(datasetTables, profile) {
  const user = profile ?? await getLoggedInUserInfo();
  const email = user.email?.trim().toLowerCase();
  const tableNames = [...new Set(datasetTables)];

  if (!email || tableNames.length === 0) {
    return {};
  }

  const { data, error } = await supabase
    .from('user_dataset_permissions')
    .select(PERMISSION_COLUMNS)
    .eq('user_email', email)
    .in('dataset_table', tableNames);

  if (error) {
    throw new Error(`Could not load dataset permissions: ${error.message}`);
  }

  const permissionMap = Object.fromEntries(
    tableNames.map((tableName) => [tableName, emptyPermissions()]),
  );

  for (const permission of data ?? []) {
    permissionMap[permission.dataset_table] = Object.fromEntries(
      DATASET_PERMISSION_FIELDS.map((field) => [field, Boolean(permission[field])]),
    );
  }

  if (user.assigned_role?.trim().toLowerCase() === 'admin') {
    for (const tableName of tableNames) {
      permissionMap[tableName] = Object.fromEntries(
        DATASET_PERMISSION_FIELDS.map((field) => [field, true]),
      );
    }
  }

  return permissionMap;
}

export async function getDepartmentUsers() {
  const { data, error } = await supabase.rpc('get_department_users');

  if (error) {
    throw new Error(`Could not load department users: ${error.message}`);
  }

  return data ?? [];
}

export async function getDepartmentDatasetPermissionRows(department) {
  const { data, error } = await supabase
    .from('user_dataset_permissions')
    .select(PERMISSION_COLUMNS)
    .eq('department', department)
    .order('user_email')
    .order('dataset_table');

  if (error) {
    throw new Error(`Could not load department dataset permissions: ${error.message}`);
  }

  return data ?? [];
}

export async function saveDepartmentDatasetPermissions(user, datasets, permissionMap) {
  const email = user.email?.trim().toLowerCase();
  const department = user.department?.trim();

  if (!email || !department) {
    throw new Error('A department user is required to save permissions.');
  }

  const permissionRows = datasets.map((datasetTable) => ({
    user_email: email,
    department,
    dataset_table: datasetTable,
    ...Object.fromEntries(
      DATASET_PERMISSION_FIELDS.map((field) => [
        field,
        Boolean(permissionMap[datasetTable]?.[field]),
      ]),
    ),
  }));
  if (permissionRows.length === 0) {
    return;
  }

  const { error } = await supabase
    .from('user_dataset_permissions')
    .upsert(permissionRows, { onConflict: 'user_email,dataset_table' });

  if (error) {
    throw new Error(`Could not save dataset permissions: ${error.message}`);
  }
}
