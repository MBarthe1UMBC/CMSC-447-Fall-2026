export function filterDatasetRows(rows, filters = {}) {
  const {
    filterColumn = '',
    filterValue = '',
    dateColumn = '',
    startDate = '',
    endDate = '',
  } = filters;

  return rows.filter((row) => {
    if (filterColumn && filterValue.trim() !== '') {
      const cell = String(row[filterColumn] ?? '').toLowerCase();
      if (!cell.includes(filterValue.trim().toLowerCase())) {
        return false;
      }
    }

    if (dateColumn && (startDate || endDate)) {
      const date = String(row[dateColumn] ?? '').slice(0, 10);
      if (!date || (startDate && date < startDate) || (endDate && date > endDate)) {
        return false;
      }
    }

    return true;
  });
}
