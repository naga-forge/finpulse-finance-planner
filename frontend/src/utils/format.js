export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatINRDecimal(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const CATEGORY_COLORS = {
  Food: '#8b5cf6',
  Transportation: '#3b82f6',
  Education: '#06b6d4',
  Shopping: '#ec4899',
  Entertainment: '#f59e0b',
  Healthcare: '#10b981',
  Bills: '#ef4444',
  Others: '#64748b',
  Salary: '#10b981',
  'Part-Time Job': '#3b82f6',
  Freelancing: '#8b5cf6',
  Scholarship: '#06b6d4',
  Allowance: '#f59e0b',
  Dividends: '#22c55e',
};

export const CHART_PALETTE = [
  '#8b5cf6',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#ef4444',
  '#6366f1',
];

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
