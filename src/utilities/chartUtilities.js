export function getDatasetChartTitle(config) {
  if (typeof config?.title === 'string' && config.title.trim()) {
    return config.title.trim();
  }

  if (config?.type === 'pie') {
    return `${config.labelColumn} distribution`;
  }

  if (config?.type === 'bar') {
    return `Count by ${config.labelColumn}`;
  }

  if (config?.type === 'line') {
    return `${config.yColumn} by ${config.xColumn}`;
  }

  return 'Chart';
}
