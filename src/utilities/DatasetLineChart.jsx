import React from 'react';
import { Chart as ChartJS, registerables } from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(...registerables);

function DatasetLineChart({ rows, config }) {
  if (!config || config.type !== 'line' || !config.xColumn || !config.yColumn) {
    return null;
  }

  const points = rows
    .map((row) => ({
      x: row[config.xColumn],
      rawY: row[config.yColumn],
    }))
    .filter(({ x, rawY }) =>
      x !== null
      && x !== undefined
      && x !== ''
      && rawY !== null
      && rawY !== undefined
      && rawY !== ''
      && typeof rawY !== 'boolean'
      && Number.isFinite(Number(rawY)),
    )
    .map(({ x, rawY }) => ({ x, y: Number(rawY) }));

  if (points.length === 0) {
    return <p style={{ color: '#475569' }}>There are no numeric values available to plot.</p>;
  }

  const xValues = points.map(({ x }) => String(x));
  const datesOnly = xValues.every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value));
  const numericXValues = points.map(({ x }) => Number(x));
  const numericX = numericXValues.every(Number.isFinite);
  const sortedPoints = [...points];

  if (datesOnly) {
    sortedPoints.sort((a, b) => String(a.x).localeCompare(String(b.x)));
  } else if (numericX) {
    sortedPoints.sort((a, b) => Number(a.x) - Number(b.x));
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '360px' }}>
      <Line
        data={{
          labels: sortedPoints.map(({ x }) => String(x)),
          datasets: [{
            label: config.yColumn,
            data: sortedPoints.map(({ y }) => y),
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37, 99, 235, 0.15)',
            pointBackgroundColor: '#2563eb',
            tension: 0.2,
          }],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: true },
            title: { display: true, text: `${config.yColumn} by ${config.xColumn}` },
          },
          scales: {
            x: {
              title: { display: true, text: config.xColumn },
            },
            y: {
              title: { display: true, text: config.yColumn },
              beginAtZero: false,
            },
          },
        }}
      />
    </div>
  );
}

export default DatasetLineChart;
