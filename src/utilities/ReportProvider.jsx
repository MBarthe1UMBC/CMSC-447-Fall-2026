import React, { useCallback, useMemo, useState } from 'react';
import { ReportContext } from './ReportContext';

function createReportItem(entry, chartConfig, previousItem) {
  const hasChart = Boolean(chartConfig);

  return {
    entry,
    chartConfig: chartConfig ?? null,
    included: previousItem?.included ?? false,
    includeDescription: previousItem?.includeDescription ?? true,
    includeChart: hasChart && (previousItem?.includeChart ?? true),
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

  const registerDataset = useCallback((entry, chartConfig) => {
    setReportItems((currentItems) => ({
      ...currentItems,
      [entry.id]: createReportItem(entry, chartConfig, currentItems[entry.id]),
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

  const setAllIncluded = useCallback((included) => {
    setReportItems((currentItems) => Object.fromEntries(
      Object.entries(currentItems).map(([datasetId, item]) => [
        datasetId,
        { ...item, included },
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
