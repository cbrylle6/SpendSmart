import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/help.css';

// Each section: title, optional intro, numbered steps, tips (notes) and a shortcut link.
const STUDENT_SECTIONS = [
  {
    id: 'getting-started',
    title: 'Getting started',
    intro: 'SpendSmart helps you record what you spend, set limits, and see where your money goes.',
    steps: [
      <>
        Open <strong>Register</strong>, then enter your full name, your email and a password (at least
        8 characters, with a letter and a number).
      </>,
      <>
        Log in with your email and password. Use <strong>Log out</strong> at the top right when you
        are done.
      </>,
      <>
        Start by adding an expense, then set a budget. The Dashboard fills in as you add data.
      </>,
    ],
  },
  {
    id: 'expenses',
    title: 'Add and manage expenses',
    steps: [
      <>
        Go to <strong>Expenses</strong> and click <strong>Add expense</strong>.
      </>,
      <>
        Type a <strong>description</strong>, for example "Jeepney fare". After a few characters the AI
        suggests a category (see the next section).
      </>,
      <>
        Enter the <strong>amount</strong> in pesos and check the <strong>date</strong>. It starts as
        today.
      </>,
      <>
        Click <strong>Add expense</strong> to save it.
      </>,
    ],
    notes: [
      <>
        To change an expense, click <strong>Edit</strong> on its row. To remove it, click{' '}
        <strong>Delete</strong> and confirm. A deleted expense cannot be brought back.
      </>,
      <>
        To find expenses, use the search box at the top, the <strong>Category</strong> filter and the{' '}
        <strong>From</strong> and <strong>To</strong> dates. <strong>Clear filters</strong> resets
        them.
      </>,
    ],
    link: { to: '/expenses/new', label: 'Add an expense' },
  },
  {
    id: 'ai',
    title: 'AI category suggestions',
    intro: 'While you type a description, a trained model suggests a category for you.',
    steps: [
      <>
        Type at least 3 characters in the description. A green <strong>AI</strong> box appears with
        its suggestion and how sure it is.
      </>,
      <>
        If it is at least 40% sure, it selects the category for you. If it is not sure, it shows its
        best guess and leaves the choice to you.
      </>,
      <>
        To use a different category, click one of the options in the AI box or use the{' '}
        <strong>Category</strong> dropdown. <strong>Your choice is what gets saved.</strong>
      </>,
    ],
    notes: [
      <>
        The AI learned from a small set of examples, so it can be wrong, especially for unusual
        descriptions. Always check the category before you save.
      </>,
      <>
        If you see "AI suggestions are not available right now", just choose the category yourself.
      </>,
      <>Suggestions appear when you add a new expense, not when you edit one.</>,
    ],
  },
  {
    id: 'budgets',
    title: 'Budgets and warnings',
    steps: [
      <>
        Go to <strong>Budgets</strong> and click <strong>Add budget</strong>.
      </>,
      <>
        Choose what it covers: <strong>All spending</strong>, or one category.
      </>,
      <>Choose when it resets: every month, or every week (Monday to Sunday).</>,
      <>
        Enter the <strong>limit</strong> in pesos and the <strong>Warn me at</strong> percent (80 is a
        good start), then click <strong>Create budget</strong>.
      </>,
    ],
    notes: [
      <>
        Each budget card shows how much you spent, how much is left and a progress bar. It turns{' '}
        <strong>amber</strong> near the warning level and <strong>red</strong> when you go over.
      </>,
      <>
        You also get a notification in the bell at the top: once when you reach the warning level and
        once when you pass the limit, for each period.
      </>,
      <>
        You can have one budget for each category and period. To change a budget, use{' '}
        <strong>Edit</strong>.
      </>,
    ],
    link: { to: '/budgets', label: 'Go to Budgets' },
  },
  {
    id: 'dashboard',
    title: 'Reading the Dashboard',
    intro: 'The Dashboard summarizes your spending from the expenses you recorded.',
    notes: [
      <>
        <strong>Spent this week</strong> counts from Monday until today. <strong>Total expenses</strong>{' '}
        is this month's spending.
      </>,
      <>
        <strong>Monthly budget</strong> and <strong>Remaining budget</strong> use your overall monthly
        budget. If it says "Not set", create a monthly budget for All spending on the Budgets page.
      </>,
      <>
        The <strong>Expense overview</strong> chart switches between this week and the last 6 months.{' '}
        <strong>Category breakdown</strong> shows this month's spending by category.
      </>,
      <>
        <strong>Budget usage</strong> lists the budgets closest to their limit.{' '}
        <strong>Recent transactions</strong> shows your latest 8 expenses, and the search box at the
        top filters them.
      </>,
      <>
        The page refreshes by itself every 30 seconds. Use <strong>Refresh</strong> to update right
        away.
      </>,
    ],
    link: { to: '/dashboard', label: 'Open the Dashboard' },
  },
  {
    id: 'reports',
    title: 'Reports',
    steps: [
      <>
        Go to <strong>Reports</strong> and choose <strong>Daily</strong>, <strong>Weekly</strong> or{' '}
        <strong>Monthly</strong>.
      </>,
      <>
        Change the <strong>From</strong> and <strong>To</strong> dates if you want a different range.
      </>,
      <>Read the summary cards, the chart, the category breakdown and the history table.</>,
    ],
    notes: [
      <>Daily reports cover up to 92 days. Any report covers at most one year.</>,
      <>
        The first and last week or month can be partial, because they are cut off by your dates.
      </>,
    ],
    link: { to: '/reports', label: 'Open Reports' },
  },
  {
    id: 'categories',
    title: 'Categories',
    intro:
      'SpendSmart has 10 ready-made categories: Food, Transportation, School Supplies, School Expenses, Communication, Entertainment, Health, Shopping, Bills and Other.',
    notes: [
      <>
        The <strong>Categories</strong> page shows how much you spent in each one this month and in
        total, with a <strong>View expenses</strong> link.
      </>,
      <>The categories are fixed, so you cannot add or rename them.</>,
    ],
    link: { to: '/categories', label: 'Open Categories' },
  },
  {
    id: 'account',
    title: 'Your account and notifications',
    steps: [
      <>
        Go to <strong>Settings</strong> to change your name, email or password.
      </>,
      <>To change your password, enter your current password first, then the new one twice.</>,
    ],
    notes: [
      <>
        The bell at the top shows your latest notifications. Click <strong>Mark all as read</strong>{' '}
        to clear the badge.
      </>,
    ],
    link: { to: '/settings', label: 'Open Settings' },
  },
];

const ADMIN_SECTIONS = [
  {
    id: 'admin-dashboard',
    title: 'Admin dashboard',
    intro:
      'Administrators manage accounts and watch system activity. Student pages such as Expenses and Budgets are not part of the admin menu.',
    notes: [
      <>
        The cards show total users, new users this week, users who logged in during the last 24
        hours, and expenses recorded.
      </>,
      <>
        The <strong>Users</strong> table lists every account. Search by name or email and filter by
        status.
      </>,
      <>
        <strong>Suspend</strong> stops a student from logging in until you click{' '}
        <strong>Reactivate</strong>. You cannot suspend yourself or another administrator.
      </>,
      <>
        <strong>Recent activity</strong> shows what happened, such as logins and expenses added. It
        never shows what students bought or the amounts.
      </>,
      <>
        The page refreshes every 30 seconds. Use <strong>Refresh</strong> to update right away.
      </>,
    ],
    link: { to: '/admin', label: 'Open the admin dashboard' },
  },
  {
    id: 'account',
    title: 'Your account',
    steps: [
      <>
        Go to <strong>Settings</strong> to change your name, email or password.
      </>,
      <>To change your password, enter your current password first, then the new one twice.</>,
    ],
    link: { to: '/settings', label: 'Open Settings' },
  },
];

const STUDENT_FAQ = [
  {
    q: 'Why does the Monthly budget say "Not set"?',
    a: 'You have no budget for All spending that resets every month. Create one on the Budgets page.',
  },
  {
    q: 'The AI chose the wrong category. What do I do?',
    a: 'Pick the correct one in the AI box or the Category dropdown before you save. Your correction is saved with the expense.',
  },
  {
    q: 'Can I add my own category?',
    a: 'Not at the moment. The ten categories are fixed.',
  },
  {
    q: 'Can an administrator see my expenses?',
    a: 'No. Administrators see account details and activity such as "added an expense", but not the description or the amount.',
  },
  {
    q: 'My numbers did not change after I added an expense.',
    a: 'The Dashboard refreshes every 30 seconds and whenever you open it. Click Refresh to update it right away.',
  },
  {
    q: 'I cannot log in.',
    a: 'Check your email and password. If a message says your account is suspended, contact an administrator.',
  },
  {
    q: 'I forgot my password.',
    a: 'There is no password reset yet. Please contact the person who runs your SpendSmart system.',
  },
];

const ADMIN_FAQ = [
  {
    q: 'A student says they cannot log in.',
    a: 'Open the Users table and check the status. If it says Suspended, click Reactivate.',
  },
  {
    q: 'Can I see what a student spent?',
    a: 'No. The admin dashboard shows accounts, counts and activity events only.',
  },
  {
    q: 'Can I suspend another administrator?',
    a: 'No. Only student accounts can be suspended or reactivated.',
  },
];

function GuideSection({ section }) {
  return (
    <section id={section.id} className="help-section panel">
      <h2>{section.title}</h2>
      {section.intro && <p className="help-intro">{section.intro}</p>}

      {section.steps && (
        <ol className="help-steps">
          {section.steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      )}

      {section.notes && (
        <ul className="help-notes">
          {section.notes.map((note, index) => (
            <li key={index}>{note}</li>
          ))}
        </ul>
      )}

      {section.link && (
        <Link to={section.link.to} className="button-small help-link">
          {section.link.label}
        </Link>
      )}
    </section>
  );
}

export default function HelpPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const sections = isAdmin ? ADMIN_SECTIONS : STUDENT_SECTIONS;
  const faq = isAdmin ? ADMIN_FAQ : STUDENT_FAQ;

  return (
    <>
      <div className="page-title">
        <h1>Help</h1>
        <p>
          {isAdmin
            ? 'How to manage accounts and monitor activity in SpendSmart.'
            : 'A short guide to using SpendSmart: record expenses, set budgets and read your reports.'}
        </p>
      </div>

      <div className="help-layout">
        <nav className="help-toc panel" aria-label="On this page">
          <p className="help-toc-title">On this page</p>
          <ul>
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
            <li>
              <a href="#faq">Common questions</a>
            </li>
          </ul>
        </nav>

        <div className="help-content">
          {sections.map((section) => (
            <GuideSection key={section.id} section={section} />
          ))}

          <section id="faq" className="help-section panel">
            <h2>Common questions</h2>
            {faq.map((item) => (
              <details key={item.q} className="faq-item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}