// Helpers for report periods. A period key looks like:
//   day   "2026-11-27"
//   week  "2026-11-23"  (the Monday that starts the week)
//   month "2026-11"

function toIso(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function parseKey(key, group) {
  return new Date(group === 'month' ? `${key}-01T00:00:00` : `${key}T00:00:00`);
}

const dayFormat = { month: 'short', day: 'numeric' };

// Short label for chart axes.
export function shortLabel(key, group) {
  const date = parseKey(key, group);
  if (group === 'month') {
    return date.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });
  }
  return date.toLocaleDateString('en-PH', dayFormat);
}

// Longer label for tooltips and the history table.
export function longLabel(key, group) {
  const date = parseKey(key, group);

  if (group === 'month') {
    return date.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
  }
  if (group === 'week') {
    const end = addDays(date, 6);
    const start = date.toLocaleDateString('en-PH', dayFormat);
    const finish = end.toLocaleDateString('en-PH', { ...dayFormat, year: 'numeric' });
    return `${start} to ${finish}`;
  }
  return date.toLocaleDateString('en-PH', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// A sensible starting range for each view.
export function defaultRange(group) {
  const today = new Date();
  let from;

  if (group === 'day') {
    from = addDays(today, -13); // the last 14 days
  } else if (group === 'week') {
    const thisMonday = addDays(today, -((today.getDay() + 6) % 7));
    from = addDays(thisMonday, -49); // 8 weeks including this one
  } else {
    from = new Date(today.getFullYear(), today.getMonth() - 5, 1); // 6 months including this one
  }
  return { from: toIso(from), to: toIso(today) };
}