import { supabase } from '../user-login/supabaseClient';

const isNumber = (value) => /^-?\d+(\.\d+)?$/.test(value);
const isBoolean = (value) => ['true', 'false'].includes(value.toLowerCase());

export async function createDepartmentDataset(datasetName, csvRows) {
  if (csvRows.length === 0) {
    throw new Error('The CSV file has no rows.');
  }

  const columns = Object.keys(csvRows[0]);
  const idColumn = columns[0];

  csvRows.forEach((row, index) => {
    if (!row[idColumn]) {
      throw new Error(`Row ${index + 2} is missing a ${idColumn}.`);
    }
  });

  const types = columns.map((column) => {
    const values = csvRows.map((row) => row[column]).filter((value) => value !== '');
    if (values.length > 0 && values.every(isNumber)) {
      return 'numeric';
    }
    if (values.length > 0 && values.every(isBoolean)) {
      return 'boolean';
    }
    return 'text';
  });

  const rows = csvRows.map((row) =>
    Object.fromEntries(columns.map((column) => [column, row[column] === '' ? null : row[column]])),
  );

  const { data, error } = await supabase.rpc('create_department_dataset', {
    dataset_name: datasetName,
    column_names: columns,
    column_types: types,
    rows,
  });

  if (error) {
    throw new Error(error.message);
  }

  const { error: permissionSetupError } = await supabase.rpc(
    'refresh_department_dataset_permissions',
  );
  if (permissionSetupError) {
    throw new Error(
      `The dataset was created, but its access policies could not be initialized: ${permissionSetupError.message}`,
    );
  }

  return data;
}