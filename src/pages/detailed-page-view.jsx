import React from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { dashboardEntries } from '../data/dashboardEntries';

function DetailedPageView() {
  const navigate = useNavigate();
  const location = useLocation();
  const { entryId } = useParams();
  const entry = location.state?.entry ?? dashboardEntries.find((item) => String(item.id) === entryId);

  return (
    <main style={{ minHeight: '100vh', boxSizing: 'border-box', padding: '32px', backgroundColor: '#f8fafc' }}>
      <button
        type="button"
        onClick={() => navigate('/dashboard', {
          state: { entries: location.state?.entries, selectedId: location.state?.selectedId ?? entry?.id ?? 1 },
        })}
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

      {entry ? (
        <section style={{ maxWidth: '1000px', margin: '32px auto' }}>
          <h1 style={{ margin: '0 0 8px', fontSize: '32px', letterSpacing: 'normal' }}>{entry.title} dataset</h1>
          <p style={{ marginBottom: '24px', color: '#475569' }}>
            {entry.data.length} {entry.data.length === 1 ? 'record' : 'records'}
          </p>

          {entry.data.length > 0 ? (
            <div style={{ overflowX: 'auto', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr>
                    {Object.keys(entry.data[0]).map((column) => (
                      <th
                        key={column}
                        scope="col"
                        style={{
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
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {entry.data.map((record, index) => (
                    <tr key={`${entry.id}-${index}`}>
                      {Object.keys(entry.data[0]).map((column) => (
                        <td
                          key={column}
                          style={{
                            padding: '12px 16px',
                            borderBottom: index === entry.data.length - 1 ? 'none' : '1px solid #e2e8f0',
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
          <h1 style={{ margin: '0 0 8px', fontSize: '32px', letterSpacing: 'normal' }}>Dataset not found</h1>
          <p style={{ color: '#475569' }}>The requested dashboard entry does not exist.</p>
        </section>
      )}
    </main>
  );
}

export default DetailedPageView;