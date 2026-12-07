// Shared two-column layout for the Login and Register pages.
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div className="brand auth-brand">
  <img
    className="brand-mark"
    src="/spendsmart-icon.png"
    alt="SpendSmart Icon"
  />
  <span className="brand-name">SpendSmart</span>
</div>
        <div className="auth-aside-message">
          <h2>Know where every peso goes.</h2>
          <p>
            Log your expenses, set weekly or monthly budgets, and get a warning before you
            overspend.
          </p>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </main>
    </div>
  );
}