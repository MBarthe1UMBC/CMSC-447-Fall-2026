import { getLoggedInUserInfo } from '../user-login/userHelper';
import { supabase } from '../user-login/supabaseClient';

async function getDepartment() {
  const user = await getLoggedInUserInfo();
  const department = user.department?.trim();

  if (!department) {
    throw new Error('The signed-in user does not have a department assigned.');
  }

  return department;
}

export async function getDepartmentDatasetChartConfigs() {
  const department = await getDepartment();
  const { data, error } = await supabase
    .from('dataset_charts')
    .select('dataset_name, config')
    .eq('department', department);

  if (error) {
    throw new Error(`Could not load chart configurations: ${error.message}`);
  }

  return data ?? [];
}

export async function getDatasetChartConfig(datasetName) {
  const department = await getDepartment();
  const { data, error } = await supabase
    .from('dataset_charts')
    .select('config')
    .eq('department', department)
    .eq('dataset_name', datasetName)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load chart configuration: ${error.message}`);
  }

  return data?.config ?? null;
}

export async function saveDatasetChartConfig(datasetName, config) {
  const department = await getDepartment();
  const { data, error } = await supabase
    .from('dataset_charts')
    .upsert(
      {
        department,
        dataset_name: datasetName,
        config,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'department,dataset_name' },
    )
    .select('config')
    .single();

  if (error) {
    throw new Error(`Could not save chart configuration: ${error.message}`);
  }

  return data.config;
}

export async function deleteDatasetChartConfig(datasetName) {
  const department = await getDepartment();
  const { data, error } = await supabase
    .from('dataset_charts')
    .delete()
    .eq('department', department)
    .eq('dataset_name', datasetName)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(`Could not delete chart configuration: ${error.message}`);
  }

  if (!data) {
    throw new Error('No chart configuration was deleted. Check the DELETE policy and configuration.');
  }
}
