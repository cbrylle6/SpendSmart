// Sidebar menus. "icon" must match a key in components/common/Icon.jsx.
export const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'expenses', label: 'Expenses', icon: 'expenses' },
  { id: 'categories', label: 'Categories', icon: 'categories' },
  { id: 'budgets', label: 'Budgets', icon: 'budgets' },
  { id: 'reports', label: 'Reports', icon: 'reports' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
  { id: 'help', label: 'Help', icon: 'help' },
];

// Administrators see a shorter menu.
export const adminNavItems = [
  { id: 'admin', label: 'Admin Dashboard', icon: 'shield' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
  { id: 'help', label: 'Help', icon: 'help' },
];