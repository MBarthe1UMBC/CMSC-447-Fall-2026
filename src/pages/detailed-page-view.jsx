import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import UserProfileCard from '../utilities/UserProfileCard';
import { getDepartmentOfficeDatasets } from '../../supabase-functions.js/office-database-calls/officeDatabaseRead';
import {
  appendOfficeDatasetRow,
  updateOfficeDatasetRow,
} from '../../supabase-functions.js/office-database-calls/officeDatabaseUpdate';
import {
  deleteDatasetChartConfig,
  getDatasetChartConfigs,
  saveDatasetChartConfig,
} from '../../supabase-functions.js/office-database-calls/officeDatabaseCharts';
import DatasetLineChart from '../utilities/DatasetLineChart';
import { getDatasetChartTitle } from '../utilities/chartUtilities';
import { filterDatasetRows } from '../utilities/filterDatasetRows';
import { useReport } from '../utilities/ReportContext';
import {parseCsv} from '../utilities/parseCsv';
import { deleteOfficeDatasetRow } from '../../supabase-functions.js/office-database-calls/officeDatabaseDelete';

const datasetPermissionLabels = [
  ['can_view', 'View'],
  ['can_add', 'Add rows'],
  ['can_edit', 'Edit rows'],
  ['can_delete', 'Delete rows'],
  ['can_manage_charts', 'Manage charts'],
  ['can_create_reports', 'Create reports'],
];

function DatasetPermissionsCard({ permissions, datasetTitle }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const permissionsId = useId();

  return (
    <aside
      aria-label={`Your permissions for ${datasetTitle}`}
      style={{
        boxSizing: 'border-box',
        width: 'min(100%, 320px)',
        padding: '12px 16px',
        backgroundColor: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: '8px',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.1)',
        color: '#0f172a',
        textAlign: 'left',
      }}
    >
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={permissionsId}
        onClick={() => setIsExpanded((expanded) => !expanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          padding: '9px 10px',
          border: '1px solid #bfdbfe',
          borderRadius: '6px',
          backgroundColor: '#eff6ff',
          color: '#1d4ed8',
          textAlign: 'left',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        {isExpanded ? 'Hide dataset permissions' : 'Show dataset permissions'}
        <span aria-hidden="true">{isExpanded ? '-' : '+'}</span>
      </button>
      <div id={permissionsId} hidden={!isExpanded}>
        <p style={{ margin: '10px 0 8px', color: '#475569', fontSize: '12px' }}>
          {datasetTitle}
        </p>
        <ul style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', margin: 0, padding: 0, listStyle: 'none' }}>
          {datasetPermissionLabels.map(([field, label]) => {
            const allowed = Boolean(permissions[field]);
            return (
              <li
                key={field}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '8px',
                  fontSize: '12px',
                }}
              >
                <span>{label}</span>
                <span style={{ color: allowed ? '#15803d' : '#64748b', fontWeight: 600 }}>
                  {allowed ? 'Allowed' : 'No access'}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}

function DetailedPageView() {
  const navigate = useNavigate();
  const location = useLocation();
  const { entryId } = useParams();
  const { registerDataset } = useReport();
  const [entry, setEntry] = useState(() =>
    location.state?.entry?.id === entryId ? location.state.entry : null,
  );
  const [isLoading, setIsLoading] = useState(!location.state?.entry);
  const [loadError, setLoadError] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState('edit');
  const [editingRowIndex, setEditingRowIndex] = useState(0);
  const [draftRow, setDraftRow] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [chartRecords, setChartRecords] = useState([]);
  const [chartRecordsDatasetId, setChartRecordsDatasetId] = useState(null);
  const [selectedChartId, setSelectedChartId] = useState(null);
  const [chartDraft, setChartDraft] = useState({
    title: '',
    type: 'line',
    xColumn: '',
    yColumn: '',
    labelColumn: '',
  });
  const [isChartEditorOpen, setIsChartEditorOpen] = useState(false);
  const [isChartManagerOpen, setIsChartManagerOpen] = useState(false);
  const [chartLoadedForDatasetId, setChartLoadedForDatasetId] = useState(null);
  const [isChartSaving, setIsChartSaving] = useState(false);
  const [isChartDeleting, setIsChartDeleting] = useState(false);
  const [chartError, setChartError] = useState('');
  const [chartLoadError, setChartLoadError] = useState('');
  const [chartSuccess, setChartSuccess] = useState('');
  const [isFilterSaving, setIsFilterSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const [filterColumn, setFilterColumn] = useState('');
  const [filterValue, setFilterValue] = useState('');
  const [dateColumn, setDateColumn] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  useEffect(() => {
    if (entry) {
      return undefined;
    }

    let isMounted = true;
    const loadDataset = async () => {
      try {
        const departmentDatasets = await getDepartmentOfficeDatasets();
        const departmentDataset = departmentDatasets.find((dataset) => dataset.id === entryId);

        if (!departmentDataset) {
          throw new Error('The requested dataset is not listed for your department.');
        }

        if (isMounted) {
          setEntry(departmentDataset);
        }
      } catch (error) {
        console.error('Unable to load the department dataset:', error);
        if (isMounted) {
          setLoadError(error instanceof Error ? error.message : 'Unable to load department dataset.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadDataset();

    return () => {
      isMounted = false;
    };
  }, [entry, entryId]);

  const rows = entry?.data ?? [];
  const permissions = entry?.permissions ?? {};
  const canManageCharts = Boolean(permissions.can_manage_charts);
  const canEditRows = Boolean(permissions.can_edit);
  const canAddRows = Boolean(permissions.can_add);
  const canDeleteRows = Boolean(permissions.can_delete);
  const firstRow = rows[0];
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  const numericColumns = columns.filter((column) =>
    rows.some((row) =>
      row[column] !== null
      && row[column] !== undefined
      && row[column] !== ''
      && typeof row[column] !== 'boolean'
      && Number.isFinite(Number(row[column])),
    ),
  );
  const idColumn = columns[0];
  const currentRow = rows[editingRowIndex];
    const dateColumns = columns.filter((column) => {
    const values = rows.map((row) => row[column]).filter((value) => value != null && value !== '');
    return values.length > 0 && values.every((value) => /^\d{4}-\d{2}-\d{2}/.test(String(value)));
  });

  const currentFilters = { filterColumn, filterValue, dateColumn, startDate, endDate };
  const filteredRows = filterDatasetRows(rows, currentFilters);
  const applyChartFilters = useCallback((filters = {}) => {
    const savedFilters = filters ?? {};
    setFilterColumn(savedFilters.filterColumn ?? '');
    setFilterValue(savedFilters.filterValue ?? '');
    setDateColumn(savedFilters.dateColumn ?? '');
    setStartDate(savedFilters.startDate ?? '');
    setEndDate(savedFilters.endDate ?? '');
  }, []);
  const sortedRows = sortColumn
    ? [...filteredRows].sort((a, b) => {
        const first = a[sortColumn];
        const second = b[sortColumn];
        if (first == null) {
          return 1;
        }
        if (second == null) {
          return -1;
        }
        const result = typeof first === 'number' && typeof second === 'number'
          ? first - second
          : String(first).localeCompare(String(second), undefined, { numeric: true });
        return sortDirection === 'asc' ? result : -result;
      })
    : filteredRows;
  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };
  const isChartLoading = Boolean(entry?.id && chartLoadedForDatasetId !== entry.id);
  const currentChartRecords = chartRecordsDatasetId === entry?.id ? chartRecords : [];
  const activeChartRecord = currentChartRecords.find((chart) => chart.id === selectedChartId) ?? null;
  const activeChartConfig = activeChartRecord?.config ?? null;

  useEffect(() => {
    if (entry && chartLoadedForDatasetId === entry.id) {
      registerDataset(entry, chartRecordsDatasetId === entry.id ? chartRecords : []);
    }
  }, [entry, chartLoadedForDatasetId, chartRecordsDatasetId, chartRecords, registerDataset]);

  const handleSaveChartFilters = async () => {
    if (!canManageCharts || !activeChartConfig || !activeChartRecord) {
      return;
    }

    setIsFilterSaving(true);
    setChartError('');
    setChartSuccess('');

    try {
      const savedChart = await saveDatasetChartConfig(entry.id, {
        ...activeChartConfig,
        filters: currentFilters,
      }, activeChartRecord.id);
      setChartRecords((currentCharts) => currentCharts.map((chart) =>
        chart.id === savedChart.id ? savedChart : chart,
      ));
      setChartSuccess('Current filters saved to the dashboard chart.');
    } catch (error) {
      console.error('Unable to save dataset chart filters:', error);
      setChartError(error instanceof Error ? error.message : 'Unable to save chart filters.');
    } finally {
      setIsFilterSaving(false);
    }
  };

  useEffect(() => {
    if (!entry?.id) {
      return undefined;
    }

    let isMounted = true;
    getDatasetChartConfigs(entry.id)
      .then((charts) => {
        if (isMounted) {
          const firstChart = charts[0];
          setChartRecords(charts);
          setChartRecordsDatasetId(entry.id);
          setSelectedChartId(firstChart?.id ?? null);
          setChartLoadError('');
          applyChartFilters(firstChart?.config?.filters);
        }
      })
      .catch((error) => {
        console.error('Unable to load dataset chart configurations:', error);
        if (isMounted) {
          setChartLoadError(error instanceof Error ? error.message : 'Unable to load chart configurations.');
        }
      })
      .finally(() => {
        if (isMounted) {
          setChartLoadedForDatasetId(entry.id);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [entry?.id, applyChartFilters]);

  const openChartEditor = () => {
    const savedConfig = activeChartConfig;
    const savedChartType = ['line', 'pie', 'bar'].includes(savedConfig?.type)
      ? savedConfig.type
      : 'line';
    const savedXColumn = columns.includes(savedConfig?.xColumn)
      ? savedConfig.xColumn
      : '';
    const suggestedXColumn = savedXColumn
      || columns.find((column) => rows.some((row) =>
        typeof row[column] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row[column]),
      ))
      || columns[0]
      || '';
    const suggestedYColumn = numericColumns.includes(savedConfig?.yColumn)
      ? savedConfig.yColumn
      : numericColumns[0] ?? '';
    const suggestedLabelColumn = columns.includes(savedConfig?.labelColumn)
      ? savedConfig.labelColumn
      : columns[0] ?? '';

    setChartDraft({
      title: savedConfig?.title ?? '',
      type: savedChartType,
      xColumn: suggestedXColumn,
      yColumn: suggestedYColumn,
      labelColumn: suggestedLabelColumn,
    });
    setChartError('');
    setChartSuccess('');
    setIsChartEditorOpen(true);
  };

  const openNewChartEditor = () => {
    const suggestedXColumn = columns.find((column) => rows.some((row) =>
      typeof row[column] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row[column]),
    )) || columns[0] || '';

    setSelectedChartId(null);
    setChartDraft({
      title: '',
      type: 'line',
      xColumn: suggestedXColumn,
      yColumn: numericColumns[0] ?? '',
      labelColumn: columns[0] ?? '',
    });
    setChartError('');
    setChartSuccess('');
    setIsChartEditorOpen(true);
  };

  const handleSaveChart = async (event) => {
    event.preventDefault();
    if (!canManageCharts) {
      return;
    }

    setIsChartSaving(true);
    setChartError('');
    setChartSuccess('');

    try {
      if (chartDraft.type === 'pie' || chartDraft.type === 'bar') {
        if (!chartDraft.labelColumn) {
          throw new Error('Choose a column to count labels for the chart.');
        }
      } else if (!chartDraft.xColumn || !chartDraft.yColumn || chartDraft.xColumn === chartDraft.yColumn) {
        throw new Error('Choose two different columns for the chart axes.');
      }

      const config = chartDraft.type === 'pie' || chartDraft.type === 'bar'
        ? {
          ...(chartDraft.title.trim() ? { title: chartDraft.title.trim() } : {}),
          type: chartDraft.type,
          labelColumn: chartDraft.labelColumn,
        }
        : {
          ...(chartDraft.title.trim() ? { title: chartDraft.title.trim() } : {}),
          type: 'line',
          xColumn: chartDraft.xColumn,
          yColumn: chartDraft.yColumn,
        };
      const savedChart = await saveDatasetChartConfig(entry.id, config, selectedChartId);
      setChartRecords((currentCharts) => selectedChartId
        ? currentCharts.map((chart) => (chart.id === savedChart.id ? savedChart : chart))
        : [...currentCharts, savedChart],
      );
      setChartRecordsDatasetId(entry.id);
      setSelectedChartId(savedChart.id);
      setIsChartEditorOpen(false);
      setChartSuccess(selectedChartId
        ? 'Chart updated and shared with your department.'
        : 'Chart added and shared with your department.');
    } catch (error) {
      console.error('Unable to save dataset chart configuration:', error);
      setChartError(error instanceof Error ? error.message : 'Unable to save chart configuration.');
    } finally {
      setIsChartSaving(false);
    }
  };

  const handleDeleteChart = async () => {
    if (!canManageCharts || !activeChartRecord) {
      return;
    }

    if (!window.confirm('Remove this chart from the dataset and dashboard for your department?')) {
      return;
    }

    setIsChartDeleting(true);
    setChartError('');
    setChartSuccess('');

    try {
      await deleteDatasetChartConfig(activeChartRecord.id);
      const remainingCharts = currentChartRecords.filter((chart) => chart.id !== activeChartRecord.id);
      setChartRecords(remainingCharts);
      setSelectedChartId(remainingCharts[0]?.id ?? null);
      applyChartFilters(remainingCharts[0]?.config?.filters);
      setIsChartEditorOpen(false);
      setChartSuccess('Chart removed from this dataset and dashboard.');
    } catch (error) {
      console.error('Unable to delete dataset chart configuration:', error);
      setChartError(error instanceof Error ? error.message : 'Unable to remove chart.');
    } finally {
      setIsChartDeleting(false);
    }
  };

  const openEditEditor = () => {
    if (!canEditRows || !currentRow || !idColumn) {
      return;
    }

    setEditorMode('edit');
    setDraftRow({ ...currentRow });
    setSaveError('');
    setSaveSuccess('');
    setIsEditorOpen(true);
  };

  const openAddEditor = () => {
    if (!canAddRows || !firstRow || !idColumn) {
      return;
    }

    setEditorMode('add');
    setDraftRow(Object.fromEntries(columns.map((column) => [
      column,
      typeof firstRow[column] === 'boolean' ? false : '',
    ])));
    setSaveError('');
    setSaveSuccess('');
    setIsEditorOpen(true);
  };

  const cancelEditing = () => {
    setIsEditorOpen(false);
    setDraftRow(null);
    setSaveError('');
  };
    const handleDelete = async () => {
    if (!canDeleteRows || !currentRow || !idColumn) {
      return;
    }

    const idValue = currentRow[idColumn];
    if (!window.confirm(`Delete ${idColumn} ${idValue}? This cannot be undone.`)) {
      return;
    }

    setIsSaving(true);
    setSaveError('');
    setSaveSuccess('');

    try {
      await deleteOfficeDatasetRow(entry.id, idColumn, idValue);
      const remainingRows = rows.filter((_, index) => index !== editingRowIndex);
      setEntry((currentEntry) => ({ ...currentEntry, data: remainingRows }));

      if (remainingRows.length === 0) {
        setIsEditorOpen(false);
        setDraftRow(null);
      } else {
        const nextIndex = Math.min(editingRowIndex, remainingRows.length - 1);
        setEditingRowIndex(nextIndex);
        setDraftRow({ ...remainingRows[nextIndex] });
      }
      setSaveSuccess(`Deleted ${idColumn} ${idValue}.`);
    } catch (error) {
      console.error('Unable to delete dataset row:', error);
      setSaveError(error instanceof Error ? error.message : 'Unable to delete row.');
    } finally {
      setIsSaving(false);
    }
  };

    const handleCsvUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!canAddRows || !file) {
      return;
    }

    setIsUploading(true);
    setUploadError('');
    setUploadMessage('');
    const savedRows = [];

    try {
      const csvRows = parseCsv(await file.text());

      if (csvRows.length === 0) {
        throw new Error('The CSV file has no rows.');
      }

      const csvColumns = Object.keys(csvRows[0]);
      const missingColumns = columns.filter((column) => !csvColumns.includes(column));
      if (missingColumns.length > 0) {
        throw new Error(`The CSV is missing these columns: ${missingColumns.join(', ')}`);
      }

      const existingIds = new Set(rows.map((row) => String(row[idColumn])));
      const newRows = csvRows.map((csvRow, index) => {
        const id = csvRow[idColumn];
        if (!id) {
          throw new Error(`Row ${index + 2} is missing a ${idColumn}.`);
        }
        if (existingIds.has(id)) {
          throw new Error(`${idColumn} ${id} already exists.`);
        }
        existingIds.add(id);

        return Object.fromEntries(columns.map((column) => {
          const value = csvRow[column];
          const sampleValue = firstRow[column];

          if (value === '') {
            return [column, null];
          }
          if (typeof sampleValue === 'number') {
            if (Number.isNaN(Number(value))) {
              throw new Error(`Row ${index + 2}: ${column} must be a number.`);
            }
            return [column, Number(value)];
          }
          if (typeof sampleValue === 'boolean') {
            return [column, value.toLowerCase() === 'true'];
          }
          return [column, value];
        }));
      });

      for (const newRow of newRows) {
        savedRows.push(await appendOfficeDatasetRow(entry.id, newRow));
      }

      setUploadMessage(`${savedRows.length} ${savedRows.length === 1 ? 'row' : 'rows'} uploaded.`);
    } catch (error) {
      console.error('Unable to upload CSV:', error);
      setUploadError(error instanceof Error ? error.message : 'Unable to upload CSV.');
    } finally {
      if (savedRows.length > 0) {
        setEntry((currentEntry) => ({
          ...currentEntry,
          data: [...currentEntry.data, ...savedRows],
        }));
      }
      setIsUploading(false);
      event.target.value = '';
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if ((editorMode === 'add' && !canAddRows) || (editorMode === 'edit' && !canEditRows)) {
      return;
    }

    setIsSaving(true);
    setSaveError('');
    setSaveSuccess('');

    try {
      if (editorMode === 'add') {
        if (draftRow[idColumn] === '') {
          throw new Error(`Enter a value for ${idColumn}.`);
        }

        const newRow = Object.fromEntries(columns.map((column) => {
          const value = draftRow[column];
          const sampleValue = firstRow[column];
          const convertedValue = typeof sampleValue === 'number' && value !== ''
            ? Number(value)
            : value;
          return [column, convertedValue === '' ? null : convertedValue];
        }));
        const savedRow = await appendOfficeDatasetRow(entry.id, newRow);

        setEntry((currentEntry) => ({
          ...currentEntry,
          data: [...currentEntry.data, savedRow],
        }));
        setEditingRowIndex(rows.length);
        setDraftRow({ ...savedRow });
        setSaveSuccess('New row appended to Supabase.');
      } else {
        const savedRow = await updateOfficeDatasetRow(
          entry.id,
          idColumn,
          currentRow[idColumn],
          Object.fromEntries(columns
            .filter((column) => column !== idColumn)
            .map((column) => [column, draftRow[column]])),
        );

        setEntry((currentEntry) => ({
          ...currentEntry,
          data: currentEntry.data.map((row, index) =>
            index === editingRowIndex ? savedRow : row,
          ),
        }));
        setDraftRow({ ...savedRow });
        setSaveSuccess('Changes saved to Supabase.');
      }
    } catch (error) {
      console.error('Unable to save dataset row:', error);
      setSaveError(error instanceof Error ? error.message : 'Unable to save changes.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '32px', backgroundColor: 'transparent' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px' }}>
          <button
            type="button"
            onClick={() => navigate('/dashboard', { state: { selectedId: entry?.id } })}
            style={{
              padding: '9px 14px',
              backgroundColor: '#ffffff',
              color: '#1e293b',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            Back to dashboard
          </button>
          <UserProfileCard />
        </div>
      </div>
      {entry && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 30,
          width: 'min(300px, calc(100vw - 48px))',
        }}>
          <DatasetPermissionsCard
            permissions={entry.permissions ?? {}}
            datasetTitle={entry.title}
          />
        </div>
      )}

      {entry ? (
        <section style={{ maxWidth: '1000px', margin: '32px auto' }}>
          <h1 style={{ margin: '0 0 8px', fontSize: '32px', letterSpacing: 'normal' }}>{entry.title} dataset</h1>
          <p style={{ marginBottom: '16px', color: '#475569' }}>
            {filteredRows.length === rows.length
              ? `${rows.length} ${rows.length === 1 ? 'record' : 'records'}`
              : `Showing ${filteredRows.length} of ${rows.length} records`}
          </p>
          {rows.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
              <select
                value={filterColumn}
                onChange={(event) => setFilterColumn(event.target.value)}
                style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
              >
                <option value="">Filter by column...</option>
                {columns.map((column) => (
                  <option key={column} value={column}>{column}</option>
                ))}
              </select>
              <input
                type="text"
                value={filterValue}
                onChange={(event) => setFilterValue(event.target.value)}
                placeholder="Type to filter"
                disabled={!filterColumn}
                style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', minWidth: '200px' }}
              />
              {(filterColumn || filterValue || dateColumn || startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterColumn('');
                    setFilterValue('');
                    setDateColumn('');
                    setStartDate('');
                    setEndDate('');
                  }}
                  style={{ padding: '8px 12px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}
                >
                  Clear
                </button>
              )}
              {activeChartConfig && canManageCharts && (
                <button
                  type="button"
                  title="Apply the created filter to your saved chart configuration"
                  onClick={handleSaveChartFilters}
                  disabled={isFilterSaving || isChartSaving || isChartDeleting}
                  style={{ padding: '8px 12px', backgroundColor: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}
                >
                  {isFilterSaving ? 'Saving...' : 'Save filtered chart'}
                </button>
              )}
            </div>
          )}
          
          {dateColumns.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={dateColumn}
                onChange={(event) => setDateColumn(event.target.value)}
                style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
              >
                <option value="">Filter by date...</option>
                {dateColumns.map((column) => (
                  <option key={column} value={column}>{column}</option>
                ))}
              </select>
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                disabled={!dateColumn}
                style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
              />
              <span style={{ color: '#475569', fontSize: '14px' }}>to</span>
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                disabled={!dateColumn}
                style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
              />
            </div>
          )}

          {chartLoadError && <p role="alert" style={{ color: '#b91c1c' }}>Chart configuration unavailable: {chartLoadError}</p>}
          {chartError && !isChartEditorOpen && <p role="alert" style={{ color: '#b91c1c' }}>{chartError}</p>}
          {activeChartConfig && (
            <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
              <DatasetLineChart rows={filteredRows} config={activeChartConfig} />
            </div>
          )}
          {!isChartLoading && currentChartRecords.length === 0 && (
            <p style={{ marginBottom: '24px', color: '#475569' }}>No charts have been saved for this dataset yet.</p>
          )}
          {chartSuccess && <p role="status" style={{ color: '#15803d' }}>{chartSuccess}</p>}

          {entry.data.length > 0 ? (
            <div style={{ overflowX: 'auto', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column}
                        scope="col"
                        onClick={() => handleSort(column)}
        
                        style={{
                          cursor: 'pointer',
                          padding: '12px 16px',
                          backgroundColor: '#f1f5f9',
                          borderBottom: '1px solid #e2e8f0',
                          color: '#334155',
                          fontSize: '13px',
                          textTransform: 'capitalize',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {column.replace(/([A-Z])/g, ' $1')}
                        {sortColumn === column ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sortedRows.map((record, index) => (
                    <tr key={`${entry.id}-${index}`}>
                      {columns.map((column) => (
                        <td
                          key={column}
                          style={{
                            padding: '12px 16px',
                            borderBottom: index === sortedRows.length - 1 ? 'none' : '1px solid #e2e8f0',
                            color: '#475569',
                            fontSize: '14px',
                          }}
                        >
                          {String(record[column] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: '#475569' }}>This entry does not have any dataset records yet.</p>
          )}
        </section>
      ) : (
        <section style={{ maxWidth: '1000px', margin: '32px auto' }}>
          <h1 style={{ margin: '0 0 8px', fontSize: '32px', letterSpacing: 'normal' }}>
            {isLoading ? 'Loading dataset...' : 'Dataset unavailable'}
          </h1>
          {loadError && <p role="alert" style={{ color: '#b91c1c' }}>{loadError}</p>}
        </section>
      )}
      {entry && canManageCharts && (
        <div style={{ position: 'fixed', left: '24px', bottom: '24px', zIndex: 20 }}>
          {isChartManagerOpen && (
            <section
              id="chart-manager-panel"
              aria-label="Manage dataset charts"
              style={{
                position: 'fixed',
                left: '24px',
                bottom: '82px',
                width: 'min(360px, calc(100vw - 32px))',
                maxHeight: 'min(60vh, 480px)',
                overflowY: 'auto',
                boxSizing: 'border-box',
                padding: '18px',
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.2)',
                textAlign: 'left',
              }}
            >
              <h2 style={{ margin: '0 0 12px', fontSize: '18px' }}>Manage charts</h2>
              <label htmlFor="saved-chart-select" style={{ display: 'block', marginBottom: '10px', fontSize: '14px', fontWeight: 600 }}>
                Switch chart
              </label>
              <select
                id="saved-chart-select"
                value={selectedChartId ?? ''}
                onChange={(event) => {
                  const nextChartId = event.target.value || null;
                  const nextChart = currentChartRecords.find((chart) => chart.id === nextChartId);
                  setSelectedChartId(nextChartId);
                  applyChartFilters(nextChart?.config?.filters);
                  setIsChartEditorOpen(false);
                }}
                disabled={isChartLoading || currentChartRecords.length === 0}
                style={{ display: 'block', width: '100%', marginBottom: '12px', padding: '9px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
              >
                {currentChartRecords.length === 0 ? (
                  <option value="">No saved charts</option>
                ) : (
                  <>
                    {!selectedChartId && <option value="">New chart (not saved)</option>}
                    {currentChartRecords.map((chart) => (
                      <option key={chart.id} value={chart.id}>
                        {getDatasetChartTitle(chart.config)}
                      </option>
                    ))}
                  </>
                )}
              </select>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsChartManagerOpen(false);
                    openChartEditor();
                  }}
                  disabled={!activeChartRecord || isChartLoading || isChartDeleting}
                  style={{ flex: '1 1 auto', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#ffffff', cursor: 'pointer' }}
                >
                  Edit selected
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsChartManagerOpen(false);
                    openNewChartEditor();
                  }}
                  disabled={rows.length === 0 || isChartLoading || isChartDeleting}
                  style={{ flex: '1 1 auto', padding: '9px 12px', border: '1px solid #2563eb', borderRadius: '6px', backgroundColor: '#2563eb', color: '#ffffff', cursor: 'pointer' }}
                >
                  Add chart
                </button>
              </div>
              {chartLoadError && (
                <p role="alert" style={{ margin: '10px 0 0', color: '#b91c1c', fontSize: '13px' }}>
                  Charts unavailable: {chartLoadError}
                </p>
              )}
            </section>
          )}
          <button
            type="button"
            title="Create a chart visualization from the data to share with your department"
            aria-expanded={isChartManagerOpen}
            aria-controls="chart-manager-panel"
            onClick={() => {
              const shouldOpen = !isChartManagerOpen;
              setIsChartManagerOpen(shouldOpen);
              if (shouldOpen) {
                setIsChartEditorOpen(false);
              }
            }}
            disabled={isChartLoading || isEditorOpen}
            style={{
              padding: '11px 16px',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
              cursor: isChartLoading ? 'wait' : 'pointer',
              fontSize: '14px',
              fontWeight: '600',
            }}
          >
            {isChartManagerOpen ? 'Close chart manager' : 'Manage charts'}
          </button>
        </div>
      )}
      {isChartEditorOpen && entry && canManageCharts && (
        <form
          onSubmit={handleSaveChart}
          style={{
            position: 'fixed',
            left: '24px',
            bottom: '76px',
            zIndex: 10,
            width: 'min(340px, calc(100vw - 48px))',
            boxSizing: 'border-box',
            padding: '20px',
            backgroundColor: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.18)',
          }}
        >
          <h2 style={{ margin: '0 0 12px', fontSize: '20px' }}>
            {selectedChartId ? 'Edit chart' : 'Add chart'}
          </h2>
          <label style={{ display: 'block', marginBottom: '12px', fontSize: '14px' }}>
            Chart name (optional)
            <input
              type="text"
              value={chartDraft.title}
              onChange={(event) => setChartDraft((current) => ({ ...current, title: event.target.value }))}
              maxLength={100}
              placeholder="For example, Enrollment by year"
              style={{ display: 'block', width: '100%', marginTop: '4px', padding: '8px', boxSizing: 'border-box' }}
            />
          </label>
          <label style={{ display: 'block', marginBottom: '12px', fontSize: '14px' }}>
            Chart type
            <select
              value={chartDraft.type}
              onChange={(event) => setChartDraft((current) => ({
                ...current,
                type: event.target.value,
              }))}
              style={{ display: 'block', width: '100%', marginTop: '4px', padding: '8px', boxSizing: 'border-box' }}
            >
              <option value="line">Line</option>
              <option value="pie">Pie</option>
              <option value="bar">Bar</option>
            </select>
          </label>
          {chartDraft.type === 'pie' || chartDraft.type === 'bar' ? (
            <label style={{ display: 'block', marginBottom: '12px', fontSize: '14px' }}>
              Label column (each unique value is counted)
              <select
                value={chartDraft.labelColumn}
                onChange={(event) => setChartDraft((current) => ({ ...current, labelColumn: event.target.value }))}
                required
                style={{ display: 'block', width: '100%', marginTop: '4px', padding: '8px', boxSizing: 'border-box' }}
              >
                {columns.map((column) => <option key={column} value={column}>{column}</option>)}
              </select>
            </label>
          ) : (
            <>
              <label style={{ display: 'block', marginBottom: '12px', fontSize: '14px' }}>
                X-axis column (date or other value)
                <select
                  value={chartDraft.xColumn}
                  onChange={(event) => setChartDraft((current) => ({ ...current, xColumn: event.target.value }))}
                  required
                  style={{ display: 'block', width: '100%', marginTop: '4px', padding: '8px', boxSizing: 'border-box' }}
                >
                  {columns.map((column) => <option key={column} value={column}>{column}</option>)}
                </select>
              </label>
              <label style={{ display: 'block', marginBottom: '12px', fontSize: '14px' }}>
                Y-axis column (numeric)
                <select
                  value={chartDraft.yColumn}
                  onChange={(event) => setChartDraft((current) => ({ ...current, yColumn: event.target.value }))}
                  required
                  style={{ display: 'block', width: '100%', marginTop: '4px', padding: '8px', boxSizing: 'border-box' }}
                >
                  {numericColumns.map((column) => <option key={column} value={column}>{column}</option>)}
                </select>
              </label>
              {numericColumns.length === 0 && (
                <p style={{ color: '#b91c1c', fontSize: '13px' }}>This dataset has no numeric columns to use for the Y-axis.</p>
              )}
            </>
          )}
          {chartError && <p role="alert" style={{ color: '#b91c1c', fontSize: '13px' }}>{chartError}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
            {activeChartConfig && canManageCharts && (
              <button
                type="button"
                onClick={handleDeleteChart}
                disabled={isChartDeleting || isChartSaving}
                style={{
                  marginRight: 'auto',
                  padding: '8px 12px',
                  color: '#b91c1c',
                  border: '1px solid #b91c1c',
                  borderRadius: '4px',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                {isChartDeleting ? 'Removing...' : 'Remove chart'}
              </button>
            )}
            <button type="button" onClick={() => setIsChartEditorOpen(false)} disabled={isChartSaving} style={{ padding: '8px 12px' }}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={isChartSaving || (chartDraft.type === 'line' && numericColumns.length === 0)}
              style={{ padding: '8px 12px' }}
            >
              {isChartSaving ? 'Saving...' : selectedChartId ? 'Save changes' : 'Save chart'}
            </button>
          </div>
        </form>
      )}
      {entry && rows.length > 0 && !isChartManagerOpen
        && (canEditRows || canAddRows) && (
        <div style={{ position: 'fixed', right: '24px', bottom: '24px', zIndex: 10 }}>
          {isEditorOpen && draftRow && ((editorMode === 'edit' && canEditRows) || (editorMode === 'add' && canAddRows)) && (
            <form
              onSubmit={handleSave}
              style={{
                width: 'min(380px, calc(100vw - 48px))',
                maxHeight: '70vh',
                overflowY: 'auto',
                boxSizing: 'border-box',
                marginBottom: '12px',
                padding: '20px',
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.18)',
                textAlign: 'left',
              }}
            >
              <h2 style={{ margin: '0 0 12px', fontSize: '20px' }}>
                {editorMode === 'add' ? 'Add dataset row' : 'Edit dataset row'}
              </h2>
              {editorMode === 'edit' && (
                <label style={{ display: 'block', marginBottom: '12px', fontSize: '14px' }}>
                  Row ({idColumn})
                  <select
                    value={editingRowIndex}
                    onChange={(event) => {
                      const nextIndex = Number(event.target.value);
                      setEditingRowIndex(nextIndex);
                      setDraftRow({ ...rows[nextIndex] });
                      setSaveError('');
                      setSaveSuccess('');
                    }}
                    style={{ display: 'block', width: '100%', marginTop: '4px', padding: '8px', boxSizing: 'border-box' }}
                  >
                    {rows.map((row, index) => (
                      <option key={`${entry.id}-${String(row[idColumn])}`} value={index}>
                        {String(row[idColumn])}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {(editorMode === 'add' ? columns : columns.filter((column) => column !== idColumn)).map((column) => {
                const value = draftRow[column];
                const sampleValue = firstRow[column];
                const labelStyle = { display: 'block', marginBottom: '12px', fontSize: '14px' };
                const inputStyle = { display: 'block', width: '100%', marginTop: '4px', padding: '8px', boxSizing: 'border-box' };

                return (
                  <label key={column} style={labelStyle}>
                    {column}{editorMode === 'add' && column === idColumn ? ' (unique ID)' : ''}
                    {typeof sampleValue === 'boolean' ? (
                      <input
                        type="checkbox"
                        checked={value}
                        onChange={(event) => setDraftRow({ ...draftRow, [column]: event.target.checked })}
                        style={{ display: 'block', marginTop: '8px' }}
                      />
                    ) : (
                      <input
                        type={typeof sampleValue === 'number' ? 'number' : 'text'}
                        step={typeof sampleValue === 'number' ? 'any' : undefined}
                        value={value ?? ''}
                        onChange={(event) => {
                          const nextValue = typeof sampleValue === 'number' && event.target.value !== ''
                            ? Number(event.target.value)
                            : event.target.value;
                          setDraftRow({ ...draftRow, [column]: nextValue });
                        }}
                        style={inputStyle}
                      />
                    )}
                  </label>
                );
              })}
              {saveError && <p role="alert" style={{ margin: '0 0 10px', color: '#b91c1c', fontSize: '13px' }}>{saveError}</p>}
              {saveSuccess && <p role="status" style={{ margin: '0 0 10px', color: '#15803d', fontSize: '13px' }}>{saveSuccess}</p>}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                {editorMode === 'edit' && canDeleteRows && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isSaving}
                    style={{ marginRight: 'auto', padding: '8px 12px', backgroundColor: '#b91c1c', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    Delete row
                  </button>
                )}
                <button type="button" onClick={cancelEditing} disabled={isSaving} style={{ padding: '8px 12px' }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || (editorMode === 'add' && Boolean(saveSuccess))}
                  style={{ padding: '8px 12px' }}
                >
                  {isSaving ? 'Saving...' : editorMode === 'add' ? saveSuccess ? 'Added' : 'Add row' : 'Save'}
                </button>
              </div>
            </form>
          )}
          {canEditRows && (
            <button
            type="button"
            title="Change the data in a row, or remove a row"
            onClick={isEditorOpen ? cancelEditing : openEditEditor}
            style={{
              display: 'block',
              marginLeft: 'auto',
              padding: '11px 16px',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
            }}
          >
            {isEditorOpen ? 'Close editor' : 'Edit dataset row'}
            </button>
          )}
          {canAddRows && !isEditorOpen && (
            <button
              type="button"
              title="Append a row to the bottom of the dataset"
              onClick={openAddEditor}
              style={{
                display: 'block',
                marginTop: '8px',
                marginLeft: 'auto',
                padding: '11px 16px',
                backgroundColor: '#15803d',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
              }}
            >
              Add row
            </button>
          )}
          {canAddRows && !isEditorOpen && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleCsvUpload}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                title="Upload a CSV to append to the existing dataset"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                style={{
                  display: 'block',
                  marginTop: '8px',
                  marginLeft: 'auto',
                  padding: '11px 16px',
                  backgroundColor: '#7c3aed',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
                  cursor: isUploading ? 'wait' : 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                }}
              >
                {isUploading ? 'Uploading...' : 'Upload CSV'}
              </button>
            </>
          )}
          {uploadError && (
            <p role="alert" style={{ maxWidth: '300px', margin: '8px 0 0', padding: '8px 10px', backgroundColor: '#ffffff', border: '1px solid #fecaca', borderRadius: '6px', color: '#b91c1c', fontSize: '13px' }}>
              {uploadError}
            </p>
          )}
          {uploadMessage && (
            <p role="status" style={{ maxWidth: '300px', margin: '8px 0 0', padding: '8px 10px', backgroundColor: '#ffffff', border: '1px solid #bbf7d0', borderRadius: '6px', color: '#15803d', fontSize: '13px' }}>
              {uploadMessage}
            </p>
          )}
        </div>
      )}
    </main>
  );
}

export default DetailedPageView;