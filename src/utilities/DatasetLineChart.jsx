import React from 'react';
import { Chart as ChartJS, registerables } from 'chart.js';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { getDatasetChartTitle } from './chartUtilities';

ChartJS.register(...registerables);

function DatasetLineChart({ rows, config, compact = false }) {
  if (!config) {
    return null;
  }

  if (['pie', 'bar'].includes(config.type) && config.labelColumn) {
    const labelCounts = new Map();
    rows.forEach((row) => {
      const value = row[config.labelColumn];
      if (value === null || value === undefined) {
        return;
      }

      const label = String(value).trim();
      if (label) {
        labelCounts.set(label, (labelCounts.get(label) ?? 0) + 1);
      }
    });

    if (labelCounts.size === 0) {
      return <p style={{ color: '#475569' }}>There are no nonblank labels available to chart.</p>;
    }

    const labels = [...labelCounts.keys()];
    const colors = [
      '#2563eb',
      '#16a34a',
      '#f97316',
      '#9333ea',
      '#db2777',
      '#0891b2',
      '#ca8a04',
      '#4f46e5',
    ];

    if (config.type === 'bar') {
      return (
        <div style={{ position: 'relative', width: '100%', height: compact ? '280px' : '360px' }}>
          <Bar
            data={{
              labels,
              datasets: [{
                label: 'Count',
                data: labels.map((label) => labelCounts.get(label)),
                backgroundColor: '#2563eb',
              }],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { display: false },
                title: { display: true, text: getDatasetChartTitle(config) },
              },
              scales: {
                x: {
                  title: { display: true, text: config.labelColumn },
                },
                y: {
                  title: { display: true, text: 'Count' },
                  beginAtZero: true,
                  ticks: { precision: 0 },
                },
              },
            }}
          />
        </div>
      );
    }

    return (
      <div style={{ position: 'relative', width: '100%', height: compact ? '280px' : '360px' }}>
        <Pie
          data={{
            labels,
            datasets: [{
              data: labels.map((label) => labelCounts.get(label)),
              backgroundColor: labels.map((_, index) => colors[index % colors.length]),
            }],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: true },
              title: { display: true, text: getDatasetChartTitle(config) },
            },
          }}
        />
      </div>
    );
  }

  if (config.type !== 'line' || !config.xColumn || !config.yColumn) {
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
    <div style={{ position: 'relative', width: '100%', height: compact ? '280px' : '360px' }}>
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
            title: { display: true, text: getDatasetChartTitle(config) },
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
