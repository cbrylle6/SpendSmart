// Formatting helpers shared by all components.

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

export function formatCurrency(value) {
  return currencyFormatter.format(value);
}

// Short form for chart axes: 1500 -> ₱1.5k
export function formatShortCurrency(value) {
  if (value >= 1000) {
    return `₱${value / 1000}k`;
  }
  return `₱${value}`;
}

// Expects an ISO date string such as "2026-11-26".
export function formatDate(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatPercent(value) {
  return `${Math.round(value)}%`;
}