export const formatNumber = (value) => new Intl.NumberFormat('en-IN').format(Number(value || 0));

export const compactNumber = (value) => new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 1
}).format(Number(value || 0));

export const formatPercent = (value) => `${Number(value || 0).toFixed(2)}%`;

export const formatDateTime = (value) => {
  if (!value) {
    return '';
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(value);
};
