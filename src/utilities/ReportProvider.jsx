import React, { useCallback, useMemo, useState } from 'react';
import { ReportContext } from './ReportContext';

function createReportItem(entry, chartConfigs, previousItem) {
  const normalizedChartConfigs = Array.isArray(chartConfigs)
    ? chartConfigs
    : chartConfigs
      ? [{ id: `${entry.id}-legacy`, config: chartConfigs }]
      : [];
  const hasCharts = normalizedChartConfigs.length > 0;

  return {
    entry,
    chartConfigs: normalizedChartConfigs,
    included: previousItem?.included ?? false,
    includeDescription: previousItem?.includeDescription ?? true,
    includeChart: hasCharts && (previousItem?.includeChart ?? true),
    includeTable: previousItem?.includeTable ?? true,
  };
}

export function ReportProvider({ children }) {
  const [reportItems, setReportItems] = useState({});

  const registerDatasets = useCallback((entries, chartConfigs = {}) => {
    setReportItems((currentItems) => Object.fromEntries(
      entries.map((entry) => [
        entry.id,
        createReportItem(entry, chartConfigs[entry.id], currentItems[entry.id]),
      ]),
    ));
  }, []);

  const registerDataset = useCallback((entry, chartConfigs) => {
    setReportItems((currentItems) => ({
      ...currentItems,
      [entry.id]: createReportItem(entry, chartConfigs, currentItems[entry.id]),
    }));
  }, []);

  const setIncluded = useCallback((datasetId, included) => {
    setReportItems((currentItems) => ({
      ...currentItems,
      [datasetId]: { ...currentItems[datasetId], included },
    }));
  }, []);

  const setOption = useCallback((datasetId, option, value) => {
    setReportItems((currentItems) => ({
      ...currentItems,
      [datasetId]: { ...currentItems[datasetId], [option]: value },
    }));
  }, []);

  const setAllIncluded = useCallback((included, datasetIds = []) => {
    const permittedDatasetIds = new Set(datasetIds);
    setReportItems((currentItems) => Object.fromEntries(
      Object.entries(currentItems).map(([datasetId, item]) => [
        datasetId,
        {
          ...item,
          included: permittedDatasetIds.has(datasetId) ? included : false,
        },
      ]),
    ));
  }, []);

  const value = useMemo(() => ({
    reportItems,
    registerDatasets,
    registerDataset,
    setIncluded,
    setOption,
    setAllIncluded,
  }), [reportItems, registerDatasets, registerDataset, setIncluded, setOption, setAllIncluded]);

  return <ReportContext.Provider value={value}>{children}</ReportContext.Provider>;
}
