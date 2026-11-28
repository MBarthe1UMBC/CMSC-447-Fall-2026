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
    .select('id, dataset_name, config')
    .eq('department', department);

  if (error) {
    throw new Error(`Could not load chart configurations: ${error.message}`);
  }

  return data ?? [];
}

export async function getDatasetChartConfigs(datasetName) {
  const department = await getDepartment();
  const { data, error } = await supabase
    .from('dataset_charts')
    .select('id, dataset_name, config')
    .eq('department', department)
    .eq('dataset_name', datasetName);

  if (error) {
    throw new Error(`Could not load chart configurations: ${error.message}`);
  }

  return data ?? [];
}

export async function saveDatasetChartConfig(datasetName, config, chartId = null) {
  const department = await getDepartment();
  const chart = {
    department,
    dataset_name: datasetName,
    config,
    updated_at: new Date().toISOString(),
  };
  const query = chartId
    ? supabase
      .from('dataset_charts')
      .update(chart)
      .eq('department', department)
      .eq('dataset_name', datasetName)
      .eq('id', chartId)
    : supabase
      .from('dataset_charts')
      .insert(chart);
  const { data, error } = await query
    .select('id, dataset_name, config')
    .maybeSingle();

  if (error) {
    throw new Error(`Could not save chart configuration: ${error.message}`);
  }

  if (!data) {
    throw new Error('No chart configuration was saved. Check the chart ID and database policies.');
  }

  return data;
}

export async function deleteDatasetChartConfig(chartId) {
  const department = await getDepartment();
  const { data, error } = await supabase
    .from('dataset_charts')
    .delete()
    .eq('department', department)
    .eq('id', chartId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(`Could not delete chart configuration: ${error.message}`);
  }

  if (!data) {
    throw new Error('No chart configuration was deleted. Check the DELETE policy and configuration.');
  }
}
