// Sample data used while the Express + MySQL backend is not connected.
// The shape matches what the backend endpoint GET /api/dashboard should return.
// Category colors match the categories table in database/spendsmart_db.sql.

export const sampleDashboard = {
  user: {
    name: 'Maria Santos',
    role: 'Student',
  },
  unreadNotifications: 3,
  summary: {
    totalBalance: 18450,
    totalExpenses: 6820.5,
    monthlyBudget: 10000,
  },
  overview: {
    week: [
      { label: 'Mon', amount: 320 },
      { label: 'Tue', amount: 450 },
      { label: 'Wed', amount: 180 },
      { label: 'Thu', amount: 610 },
      { label: 'Fri', amount: 890 },
      { label: 'Sat', amount: 1250 },
      { label: 'Sun', amount: 340 },
    ],
    months: [
      { label: 'Jun', amount: 5400 },
      { label: 'Jul', amount: 6100 },
      { label: 'Aug', amount: 5850 },
      { label: 'Sep', amount: 7200 },
      { label: 'Oct', amount: 6450 },
      { label: 'Nov', amount: 6820.5 },
    ],
  },
  categories: [
    { id: 1, name: 'Food', amount: 2450, color: '#16a34a' },
    { id: 2, name: 'Transportation', amount: 1180.5, color: '#0ea5e9' },
    { id: 3, name: 'School Supplies', amount: 960, color: '#f59e0b' },
    { id: 4, name: 'School Expenses', amount: 820, color: '#8b5cf6' },
    { id: 5, name: 'Communication', amount: 600, color: '#ec4899' },
    { id: 6, name: 'Entertainment', amount: 510, color: '#ef4444' },
    { id: 10, name: 'Other', amount: 300, color: '#94a3b8' },
  ],
  transactions: [
    { id: 1, name: 'Jollibee lunch', category: 'Food', date: '2026-11-26', amount: 185 },
    { id: 2, name: 'Jeepney fare', category: 'Transportation', date: '2026-11-26', amount: 26 },
    { id: 3, name: 'Notebook and ballpen', category: 'School Supplies', date: '2026-11-25', amount: 145 },
    { id: 4, name: 'Mobile data load', category: 'Communication', date: '2026-11-25', amount: 100 },
    { id: 5, name: 'Printing assignment', category: 'School Expenses', date: '2026-11-24', amount: 60 },
    { id: 6, name: 'Movie ticket', category: 'Entertainment', date: '2026-11-23', amount: 280 },
    { id: 7, name: 'Milk tea', category: 'Food', date: '2026-11-22', amount: 120 },
    { id: 8, name: 'Tricycle fare', category: 'Transportation', date: '2026-11-22', amount: 40 },
  ],
};