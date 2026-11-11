import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import UserProfileCard from '../utilities/UserProfileCard';
import { getDepartmentOfficeDatasets } from '../../supabase-functions.js/office-database-calls/officeDatabaseRead';
import { getDepartmentDatasetChartConfigs } from '../../supabase-functions.js/office-database-calls/officeDatabaseCharts';
import DatasetLineChart from '../utilities/DatasetLineChart';

function MainDashboard() {
  const location = useLocation();
  const navigate = useNavigate();

  const [entries, setEntries] = useState([]);
  const [selectedId, setSelectedId] = useState(() => location.state?.selectedId ?? null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [chartConfigs, setChartConfigs] = useState({});
  const [chartLoadError, setChartLoadError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadEntries = async () => {
      try {
        const departmentDatasets = await getDepartmentOfficeDatasets();
        if (isMounted) {
          setEntries(departmentDatasets);
          setSelectedId((currentId) =>
            departmentDatasets.some((dataset) => dataset.id === currentId)
              ? currentId
              : departmentDatasets[0]?.id ?? null,
          );
        }

        try {
          const configs = await getDepartmentDatasetChartConfigs();
          if (isMounted) {
            setChartConfigs(Object.fromEntries(configs.map(({ dataset_name: datasetName, config }) => [
              datasetName,
              config,
            ])));
          }
        } catch (error) {
          console.error('Unable to load dataset chart configurations:', error);
          if (isMounted) {
            setChartLoadError(error instanceof Error ? error.message : 'Unable to load chart configurations.');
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
  }, []);

  const activeEntry = entries.find((entry) => entry.id === selectedId);

  const handleLogout = () => {
    navigate('/');
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'sans-serif' }}>
      
      {/* ================= LEFT SIDEBAR ================= */}
      <div style={{ 
        width: '260px', 
        backgroundColor: '#f8fafc', 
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
              onClick={() => setSelectedId(entry.id)}
              style={{
                padding: '10px 12px',
                backgroundColor: selectedId === entry.id ? '#3b82f6' : '#ffffff',
                color: selectedId === entry.id ? '#ffffff' : '#0f172a',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                flexShrink: 0,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {entry.title}
            </div>
          ))}
        </div>
      </div>

      {/* ================= RIGHT MAIN CONTENT AREA ================= */}
      <div style={{ flexGrow: 1, padding: '40px', backgroundColor: '#ffffff', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
          <UserProfileCard />
        </div>
        {activeEntry ? (
          <div>
            <h1>{activeEntry.title}</h1>
            <p style={{ color: '#475569', fontSize: '16px', lineHeight: '1.5' }}>
              {activeEntry.content}
            </p>
            {chartConfigs[activeEntry.id] && (
              <div style={{ maxWidth: '900px', marginTop: '24px', padding: '20px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                <DatasetLineChart
                  rows={activeEntry.data}
                  config={chartConfigs[activeEntry.id]}
                />
              </div>
            )}
            {chartLoadError && (
              <p role="alert" style={{ color: '#b91c1c' }}>
                Chart configuration unavailable: {chartLoadError}
              </p>
            )}
            <button
              type="button"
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
