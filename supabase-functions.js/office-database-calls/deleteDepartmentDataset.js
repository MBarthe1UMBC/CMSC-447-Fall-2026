import { supabase } from '../user-login/supabaseClient';

export async function deleteDepartmentDataset(tableName) {
  const { error } = await supabase.rpc('delete_department_dataset', {
    dataset_table: tableName,
  });

  if (error) {
    throw new Error(error.message);
  }
}