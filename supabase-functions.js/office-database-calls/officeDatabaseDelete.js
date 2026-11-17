import { supabase } from '../user-login/supabaseClient';

export async function deleteOfficeDatasetRow(tableName, idColumn, idValue) {
  const { data, error } = await supabase
    .from(tableName)
    .delete()
    .eq(idColumn, idValue)
    .select();

  if (error) {
    throw new Error(`Could not delete row: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error('You do not have permission to delete this row.');
  }

  return data[0];
}