import { supabase } from '../user-login/supabaseClient';

export async function appendOfficeDatasetRow(tableName, row) {
  if (!tableName || !row || Object.keys(row).length === 0) {
    throw new Error('A dataset table and row values are required to append a row.');
  }

  const { data, error } = await supabase
    .from(tableName)
    .insert(row)
    .select()
    .single();

  if (error) {
    throw new Error(`Could not append row: ${error.message}`);
  }

  return data;
}

export async function updateOfficeDatasetRow(tableName, idColumn, idValue, updates) {
  if (!tableName || !idColumn || idValue === null || idValue === undefined) {
    throw new Error('A dataset table and unique row ID are required to save changes.');
  }

  const { data, error } = await supabase
    .from(tableName)
    .update(updates)
    .eq(idColumn, idValue)
    .select()
    .maybeSingle();

  if (error) {
    throw new Error(`Could not save changes: ${error.message}`);
  }

  if (!data) {
    throw new Error('No row was updated. Check the row ID and the table UPDATE policy.');
  }

  return data;
}
