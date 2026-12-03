import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import UserProfileCard from '../utilities/UserProfileCard';
import { getDepartmentOfficeDatasets } from '../../supabase-functions.js/office-database-calls/officeDatabaseRead';
import { getDepartmentDatasetChartConfigs } from '../../supabase-functions.js/office-database-calls/officeDatabaseCharts';
import DatasetLineChart from '../utilities/DatasetLineChart';
import { filterDatasetRows } from '../utilities/filterDatasetRows';
import { parseCsv } from '../utilities/parseCsv';
import { createDepartmentDataset } from '../../supabase-functions.js/office-database-calls/createDepartmentDataset';
import { deleteDepartmentDataset } from '../../supabase-functions.js/office-database-calls/deleteDepartmentDataset';
import { supabase } from '../../supabase-functions.js/user-login/supabaseClient';
import DatasetReportOptions from '../utilities/DatasetReportOptions';
import { useReport } from '../utilities/ReportContext';
import { getLoggedInUserInfo } from '../../supabase-functions.js/user-login/userHelper';

function MainDashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const { reportItems, registerDatasets, setAllIncluded } = useReport();

  const [entries, setEntries] = useState([]);
  const [selectedId, setSelectedId] = useState(() => location.state?.selectedId ?? null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [chartConfigs, setChartConfigs] = useState({});
  const [chartLoadError, setChartLoadError] = useState('');
  const [newDatasetName, setNewDatasetName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [createMessage, setCreateMessage] = useState('');
  const [createError, setCreateError] = useState('');
  const [showDatasetReportOptions, setShowDatasetReportOptions] = useState(false);
  const newDatasetInputRef = useRef(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [logoutError, setLogoutError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadEntries = async () => {
      try {
        const [departmentDatasets, profile] = await Promise.all([
          getDepartmentOfficeDatasets(),
          getLoggedInUserInfo(),
        ]);
        if (isMounted) {
          setEntries(departmentDatasets);
          setCurrentUser(profile);
          setSelectedId((currentId) =>
            departmentDatasets.some((dataset) => dataset.id === currentId)
              ? currentId
              : departmentDatasets[0]?.id ?? null,
          );
        }

        try {
          const configs = await getDepartmentDatasetChartConfigs();
          if (isMounted) {
            const configMap = configs.reduce((groupedConfigs, chart) => {
              groupedConfigs[chart.dataset_name] ??= [];
              groupedConfigs[chart.dataset_name].push(chart);
              return groupedConfigs;
            }, {});
            setChartConfigs(configMap);
            registerDatasets(departmentDatasets, configMap);
          }
        } catch (error) {
          console.error('Unable to load dataset chart configurations:', error);
          if (isMounted) {
            setChartLoadError(error instanceof Error ? error.message : 'Unable to load chart configurations.');
            registerDatasets(departmentDatasets);
          }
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

    loadEntries();

    return () => {
      isMounted = false;
    };
  }, [registerDatasets]);

  const activeEntry = entries.find((entry) => entry.id === selectedId);
  const activeChartConfigs = activeEntry ? chartConfigs[activeEntry.id] ?? [] : [];
  const reportableEntries = entries.filter(
    (entry) => entry.permissions?.can_create_reports,
  );
  const reportItemList = Object.values(reportItems).filter(
    (item) => item.entry.permissions?.can_create_reports,
  );
  const includedReportCount = reportItemList.filter((item) => item.included).length;
  const allDatasetsIncluded = reportItemList.length > 0 && includedReportCount === reportItemList.length;
  const someDatasetsIncluded = includedReportCount > 0 && !allDatasetsIncluded;
  const isDepartmentAdmin = currentUser?.assigned_role?.trim().toLowerCase() === 'admin';

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setLogoutError(`Unable to sign out: ${error.message}`);
      return;
    }
    navigate('/');
  };
  const handleSelectAllReports = (event) => {
    setAllIncluded(event.target.checked, reportableEntries.map((entry) => entry.id));
  };
  const handleNewDataset = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setIsCreating(true);
    setCreateError('');
    setCreateMessage('');

    try {
      const name = newDatasetName.trim() || file.name.replace(/\.csv$/i, '');
      const csvRows = parseCsv(await file.text());
      await createDepartmentDataset(name, csvRows);

      let refreshedEntries;
      try {
        refreshedEntries = await getDepartmentOfficeDatasets();
      } catch (error) {
        throw new Error(
          `The dataset was created, but the dashboard could not refresh: ${
            error instanceof Error ? error.message : 'Unable to reload datasets.'
          }`,
        );
      }

      setEntries(refreshedEntries);
      setSelectedId(
        refreshedEntries.find((entry) => entry.title === name)?.id ??
          refreshedEntries.find((entry) => !entries.some((existingEntry) => existingEntry.id === entry.id))?.id ??
          selectedId,
      );
      registerDatasets(refreshedEntries, chartConfigs);
      setCreateMessage(`Dataset "${name}" created successfully.`);
    } catch (error) {
      console.error('Unable to create dataset:', error);
      setCreateError(error instanceof Error ? error.message : 'Unable to create dataset.');
    } finally {
      setIsCreating(false);
      event.target.value = '';
    }
  }; 
  
    const handleDeleteDataset = async () => {
    if (!activeEntry) {
      return;
    }

    if (!window.confirm(`Delete the dataset "${activeEntry.title}"? This cannot be undone.`)) {
      return;
    }

    setIsDeleting(true);
    setDeleteError('');

    try {
      await deleteDepartmentDataset(activeEntry.id);
      const remainingEntries = entries.filter((entry) => entry.id !== activeEntry.id);
      setEntries(remainingEntries);
      setSelectedId(remainingEntries[0]?.id ?? null);
    } catch (error) {
      console.error('Unable to delete dataset:', error);
      setDeleteError(error instanceof Error ? error.message : 'Unable to delete dataset.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'sans-serif' }}>
      
      {/* ================= LEFT SIDEBAR ================= */}
      <div style={{ 
        width: '260px', 
        backgroundColor: 'transparent', 
        borderRight: '1px solid #e2e8f0', 
        display: 'flex', 
        flexDirection: 'column',
        padding: '16px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '18px' }}>Dashboard</h3>
          <button 
            onClick={handleLogout} 
            style={{ padding: '4px 8px', fontSize: '12px', cursor: 'pointer' }}
          >
            Logout
          </button>
        </div>
        {logoutError && <p role="alert" style={{ color: '#b91c1c' }}>{logoutError}</p>}
        {reportableEntries.length > 0 && (
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '13px', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={allDatasetsIncluded}
              ref={(checkbox) => {
                if (checkbox) {
                  checkbox.indeterminate = someDatasetsIncluded;
                }
              }}
              disabled={reportItemList.length === 0}
              onChange={handleSelectAllReports}
            />
            Select all datasets for report
          </label>
        )}

        {/* Scrollable list container */}
        <div style={{ 
          flexGrow: 1, 
          minHeight: 0,
          overflowY: 'auto', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '8px',
          paddingRight: '4px'
        }}>
          {isLoading && <p>Loading datasets...</p>}
          {loadError && <p role="alert" style={{ color: '#b91c1c' }}>{loadError}</p>}
          {entries.map((entry) => (
            <div
              key={entry.id}
              style={{
                padding: '10px 12px',
                backgroundColor: selectedId === entry.id ? '#3b82f6' : '#ffffff',
                color: selectedId === entry.id ? '#ffffff' : '#0f172a',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '14px',
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedId(entry.id)}
                style={{
                  width: '100%',
                  padding: 0,
                  background: 'none',
                  color: 'inherit',
                  border: 0,
                  cursor: 'pointer',
                  fontSize: '14px',
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {entry.title}
              </button>
              {showDatasetReportOptions && entry.permissions?.can_create_reports && (
                <DatasetReportOptions entry={entry} chartConfigs={chartConfigs[entry.id] ?? []} />
              )}
            </div>
          ))}
        </div>
        {isDepartmentAdmin && (
          <div style={{ borderTop: '1px solid #e2e8f0', marginTop: '12px', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <input
            type="text"
            value={newDatasetName}
            onChange={(event) => setNewDatasetName(event.target.value)}
            placeholder="New dataset name"
            style={{ padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
          />
          <input
            ref={newDatasetInputRef}
            type="file"
            accept=".csv"
            onChange={handleNewDataset}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            title="Type a name and upload a csv file to add a dataset"
            onClick={() => newDatasetInputRef.current?.click()}
            disabled={isCreating}
            style={{
              padding: '10px 12px',
              backgroundColor: '#7c3aed',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              cursor: isCreating ? 'wait' : 'pointer',
              fontSize: '14px',
              fontWeight: '600',
            }}
          >
            {isCreating ? 'Creating...' : 'Upload CSV as new dataset'}
          </button>
          {createError && <p role="alert" style={{ margin: 0, color: '#b91c1c', fontSize: '13px' }}>{createError}</p>}
          {createMessage && <p role="status" style={{ margin: 0, color: '#15803d', fontSize: '13px' }}>{createMessage}</p>}
          </div>
        )}
      </div>

      {/* ================= RIGHT MAIN CONTENT AREA ================= */}
      <div style={{ flexGrow: 1, padding: '40px', backgroundColor: 'transparent', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
          {reportableEntries.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
              <button
                type="button"
                title="Create a document from the selected datasets for export"
                onClick={() => navigate('/dashboard/report')}
                disabled={includedReportCount === 0}
                style={{
                  padding: '10px 16px',
                  backgroundColor: includedReportCount === 0 ? '#94a3b8' : '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: includedReportCount === 0 ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                }}
              >
                Create report ({includedReportCount})
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  aria-expanded={showDatasetReportOptions}
                  onClick={() => setShowDatasetReportOptions((visible) => !visible)}
                  style={{
                    padding: '7px 10px',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  {showDatasetReportOptions ? 'Hide' : 'Show'} dataset report options
                </button>
                <span
                  role="status"
                  style={{
                    padding: '4px 8px',
                    color: '#475569',
                    backgroundColor: '#f1f5f9',
                    borderRadius: '999px',
                    fontSize: '12px',
                  }}
                >
                  Options {showDatasetReportOptions ? 'visible' : 'hidden'}
                </span>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
            <UserProfileCard />
          </div>
        </div>
        {activeEntry ? (
          <div>
            <h1>{activeEntry.title}</h1>
            <p style={{ color: '#475569', fontSize: '16px', lineHeight: '1.5' }}>
              {activeEntry.content}
            </p>
            {activeEntry.permissions?.can_create_reports && (
              <DatasetReportOptions entry={activeEntry} chartConfigs={activeChartConfigs} />
            )}
            {activeChartConfigs.length > 0 && (
              <div className={`dataset-chart-grid${activeChartConfigs.length === 1 ? ' dataset-chart-grid--single' : ''}`}>
                {activeChartConfigs.map((chart) => (
                  <div key={chart.id} className="dataset-chart-card">
                    <DatasetLineChart
                      rows={filterDatasetRows(activeEntry.data, chart.config.filters)}
                      config={chart.config}
                      compact={activeChartConfigs.length > 1}
                    />
                  </div>
                ))}
              </div>
            )}
            {chartLoadError && (
              <p role="alert" style={{ color: '#b91c1c' }}>
                Chart configuration unavailable: {chartLoadError}
              </p>
            )}
            <button
              type="button"
              title="Enter the detailed view to edit the dataset details"
              onClick={() => navigate(`/dashboard/${encodeURIComponent(activeEntry.id)}/data`, { state: { entry: activeEntry, entries, selectedId } })}
              style={{
                marginTop: '24px',
                padding: '10px 16px',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500',
              }}
            >
              View dataset
            </button>
            {isDepartmentAdmin && (
              <button
                type="button"
                title="remove dataset from the database and delete all contents"
                onClick={handleDeleteDataset}
                disabled={isDeleting}
                style={{
                  marginTop: '24px',
                  marginLeft: '12px',
                  padding: '10px 16px',
                  backgroundColor: '#b91c1c',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: isDeleting ? 'wait' : 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                }}
              >
                {isDeleting ? 'Deleting...' : 'Delete dataset'}
              </button>
            )}
            {deleteError && <p role="alert" style={{ color: '#b91c1c' }}>{deleteError}</p>}
          </div>
        ) : loadError ? (
          <div role="alert" style={{ color: '#b91c1c' }}>{loadError}</div>
        ) : isLoading ? (
          <h2>Loading department dataset...</h2>
        ) : (
          <h2>No datasets are available for your department.</h2>
        )}
      </div>

    </div>
  );
}

export default MainDashboard
