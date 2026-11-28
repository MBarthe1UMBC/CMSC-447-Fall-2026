import { getLoggedInUserInfo } from '../user-login/userHelper';
import { supabase } from '../user-login/supabaseClient';
import { getDatasetPermissionMap } from './datasetPermissions';

const SCHEMA_CACHE_RETRIES = 5;

const delay = (milliseconds) => new Promise((resolve) => {
  setTimeout(resolve, milliseconds);
});

async function getDatasetRows(tableName) {
  for (let attempt = 0; ; attempt++) {
    const { data, error } = await supabase
      .from(tableName)
      .select('*');

    if (!error) {
      return data ?? [];
    }

    if (error.code !== 'PGRST205' || attempt === SCHEMA_CACHE_RETRIES) {
      throw new Error(`Could not load dataset "${tableName}": ${error.message}`);
    }

    await delay(250 * (2 ** attempt));
  }
}

export async function getDepartmentDatasetTableNames() {
  const { data, error } = await supabase.rpc('get_department_dataset_tables');

  if (error) {
    throw new Error(`Could not discover department datasets: ${error.message}`);
  }

  return data ?? [];
}

export async function getDepartmentOfficeDatasets() {
  const user = await getLoggedInUserInfo();
  const department = user.department?.trim();

  if (!department) {
    throw new Error('The signed-in user does not have a department assigned.');
  }

  const tableNames = await getDepartmentDatasetTableNames();
  const datasetNames = tableNames.map(({ table_name: tableName }) => tableName);
  const permissionMap = await getDatasetPermissionMap(datasetNames, user);

  const datasets = await Promise.all(tableNames.map(async ({ table_name: tableName }) => {
    return {
      id: tableName,
      title: tableName.replace(`[${department}] `, ''),
      content: `Dataset for the ${department} department.`,
      department,
      data: await getDatasetRows(tableName),
      permissions: permissionMap[tableName],
    };
  }));

  return datasets;
}
