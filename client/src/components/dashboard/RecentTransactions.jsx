import { formatCurrency, formatDate } from '../../utils/format';

export default function RecentTransactions({ transactions, categories, searchTerm }) {
  const colorByCategory = Object.fromEntries(categories.map((c) => [c.name, c.color]));

  const query = searchTerm.trim().toLowerCase();
  const visible = query
    ? transactions.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query)
      )
    : transactions;

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Recent transactions</h2>
      </div>

      {transactions.length === 0 ? (
        <p className="empty-state">No expenses yet. Add your first expense to see it here.</p>
      ) : visible.length === 0 ? (
        <p className="empty-state">No transactions match "{searchTerm}". Try a different word.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Expense</th>
              <th>Category</th>
              <th>Date</th>
              <th className="align-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => {
              const color = item.categoryColor || colorByCategory[item.category] || '#94a3b8';
              return (
                <tr key={item.id}>
                  <td data-label="Expense" className="cell-name">
                    {item.name}
                  </td>
                  <td data-label="Category">
                    <span className="pill" style={{ background: `${color}1f`, color }}>
                      {item.category}
                    </span>
                  </td>
                  <td data-label="Date">{formatDate(item.date)}</td>
                  <td data-label="Amount" className="align-right cell-amount">
                    -{formatCurrency(item.amount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}