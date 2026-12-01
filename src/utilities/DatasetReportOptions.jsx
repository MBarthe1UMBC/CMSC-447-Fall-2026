import React from 'react';
import { useReport } from './ReportContext';

function DatasetReportOptions({ entry, chartConfigs = [] }) {
  const { reportItems, setIncluded, setOption } = useReport();
  const item = reportItems[entry.id];

  if (!item || !entry.permissions?.can_create_reports) {
    return null;
  }

  const optionStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    lineHeight: '1.4',
    cursor: 'pointer',
  };

  return (
    <fieldset style={{ margin: '8px 0 0', padding: 0, border: 0 }}>
      <legend style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 }}>
        Report contents for {entry.title}
      </legend>
      <label style={{ ...optionStyle, fontWeight: 600 }}>
        <input
          type="checkbox"
          checked={item.included}
          onChange={(event) => setIncluded(entry.id, event.target.checked)}
        />
        Add to report
      </label>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', margin: '6px 0 0 22px' }}>
        <label style={optionStyle}>
          <input
            type="checkbox"
            checked={item.includeDescription}
            disabled={!item.included}
            onChange={(event) => setOption(entry.id, 'includeDescription', event.target.checked)}
          />
          Description
        </label>
        <label style={optionStyle}>
          <input
            type="checkbox"
            checked={chartConfigs.length > 0 && item.includeChart}
            disabled={!item.included || chartConfigs.length === 0}
            onChange={(event) => setOption(entry.id, 'includeChart', event.target.checked)}
          />
          Charts{chartConfigs.length === 0 ? ' (unavailable)' : ` (${chartConfigs.length})`}
        </label>
        <label style={optionStyle}>
          <input
            type="checkbox"
            checked={item.includeTable}
            disabled={!item.included}
            onChange={(event) => setOption(entry.id, 'includeTable', event.target.checked)}
          />
          Data table
        </label>
      </div>
    </fieldset>
  );
}

export default DatasetReportOptions;
