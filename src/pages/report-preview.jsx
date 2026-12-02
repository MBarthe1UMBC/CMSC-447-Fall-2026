import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DatasetLineChart from '../utilities/DatasetLineChart';
import { useReport } from '../utilities/ReportContext';
import { filterDatasetRows } from '../utilities/filterDatasetRows';

function displayValue(value) {
  if (value === null || value === undefined) {
    return '';
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function ReportPreview() {
  const navigate = useNavigate();
  const { reportItems } = useReport();
  const includedItems = Object.values(reportItems).filter(
    (item) => item.included && item.entry.permissions?.can_create_reports,
  );
  const [generatedAt] = useState(() => new Date().toLocaleString());

  return (
    <main className="report-preview" style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '32px', backgroundColor: 'transparent' }}>
      <div className="report-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', maxWidth: '1000px', margin: '0 auto 24px' }}>
        <button type="button" onClick={() => navigate('/dashboard')} style={{ padding: '9px 14px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}>
          Close
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={includedItems.length === 0}
          style={{ padding: '10px 16px', backgroundColor: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: includedItems.length === 0 ? 'not-allowed' : 'pointer', fontWeight: 600 }}
        >
          Print / Save as PDF
        </button>
      </div>

      <article style={{ maxWidth: '1000px', margin: '0 auto', padding: '40px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
        <header style={{ marginBottom: '32px', borderBottom: '2px solid #e2e8f0', paddingBottom: '20px' }}>
          <h1 style={{ margin: '0 0 8px', fontSize: '32px', letterSpacing: 'normal' }}>Dataset report</h1>
          <p style={{ color: '#475569' }}>
            Generated {generatedAt} · {includedItems.length} {includedItems.length === 1 ? 'dataset' : 'datasets'}
          </p>
        </header>

        {includedItems.length === 0 ? (
          <p role="status" style={{ color: '#475569' }}>No datasets are selected. Close this preview and add datasets from the dashboard.</p>
        ) : includedItems.map(({ entry, chartConfigs, includeDescription, includeChart, includeTable }) => {
          const columns = entry.data.length > 0 ? Object.keys(entry.data[0]) : [];

          return (
            <section key={entry.id} className="report-dataset" style={{ marginBottom: '36px' }}>
              <h2 style={{ margin: '0 0 12px', fontSize: '24px', color: '#0f172a' }}>{entry.title}</h2>
              {includeDescription && <p style={{ marginBottom: '16px', color: '#475569' }}>{entry.content}</p>}

              {includeChart && chartConfigs.length > 0 && (
                <div className={`dataset-chart-grid${chartConfigs.length === 1 ? ' dataset-chart-grid--single' : ''}`}>
                  {chartConfigs.map((chart) => (
                    <div key={chart.id} className="dataset-chart-card report-chart">
                      <DatasetLineChart
                        rows={filterDatasetRows(entry.data, chart.config.filters)}
                        config={chart.config}
                        compact={chartConfigs.length > 1}
                      />
                    </div>
                  ))}
                </div>
              )}

              {includeTable && (
                entry.data.length > 0 ? (
                  <div className="report-table-container" style={{ overflowX: 'auto', marginTop: '16px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                      <thead>
                        <tr>
                          {columns.map((column) => (
                            <th key={column} scope="col" style={{ padding: '8px', backgroundColor: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                              {column.replace(/([A-Z])/g, ' $1')}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {entry.data.map((row, rowIndex) => (
                          <tr key={`${entry.id}-${rowIndex}`}>
                            {columns.map((column) => (
                              <td key={column} style={{ padding: '8px', borderBottom: '1px solid #e2e8f0', verticalAlign: 'top' }}>
                                {displayValue(row[column])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ marginTop: '16px', color: '#475569' }}>This dataset has no records.</p>
                )
              )}
            </section>
          );
        })}
      </article>
    </main>
  );
}

export default ReportPreview;
