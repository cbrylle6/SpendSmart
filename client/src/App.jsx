import { Navigate, Route, Routes, useOutletContext } from 'react-router-dom';
import AppShell from './components/layout/AppShell';
import GuestRoute from './components/common/GuestRoute';
import ProtectedRoute from './components/common/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ExpensesPage from './pages/ExpensesPage';
import ExpenseFormPage from './pages/ExpenseFormPage';
import CategoriesPage from './pages/CategoriesPage';
import BudgetsPage from './pages/BudgetsPage';
import BudgetFormPage from './pages/BudgetFormPage';
import ReportsPage from './pages/ReportsPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import HelpPage from './pages/HelpPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ComingSoonPage from './pages/ComingSoonPage';
import { useAuth } from './context/AuthContext';
import { navItems } from './constants/navigation';
import './styles/layout.css';
import './styles/dashboard.css';
import './styles/auth.css';
import './styles/expenses.css';
import './styles/categories.css';
import './styles/budgets.css';
import './styles/reports.css';
import './styles/admin.css';
import './styles/theme.css';

// Pages that are already built (any other menu item shows the placeholder).
const builtPages = [
  'dashboard',
  'expenses',
  'categories',
  'budgets',
  'reports',
  'help',
];

// Students see their dashboard; administrators are sent to the admin dashboard.
function DashboardRoute() {
  const { user } = useAuth();
  const context = useOutletContext();

  if (user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }
  return <DashboardPage {...context} />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardRoute />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/expenses/new" element={<ExpenseFormPage />} />
          <Route path="/expenses/:id/edit" element={<ExpenseFormPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/budgets" element={<BudgetsPage />} />
          <Route path="/budgets/new" element={<BudgetFormPage />} />
          <Route path="/budgets/:id/edit" element={<BudgetFormPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/help" element={<HelpPage />} />

          {/* Only administrators can open this; students are sent back to /dashboard */}
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>

          {navItems
            .filter((item) => !builtPages.includes(item.id))
            .map((item) => (
              <Route
                key={item.id}
                path={`/${item.id}`}
                element={<ComingSoonPage title={item.label} />}
              />
            ))}
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}