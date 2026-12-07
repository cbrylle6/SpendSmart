import Icon from '../common/Icon';

// tone: 'blue' | 'red' | 'green' | 'amber' (controls the icon color)
// progress: optional number 0-100, draws a progress bar under the value
export default function SummaryCard({ title, value, icon, tone = 'green', note, progress }) {
  return (
    <article className="summary-card">
      <div className="summary-card-head">
        <span className="summary-card-title">{title}</span>
        <span className={`summary-icon tone-${tone}`}>
          <Icon name={icon} size={20} />
        </span>
      </div>
      <p className="summary-card-value">{value}</p>
      {progress !== undefined && (
        <div
          className="progress"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span
            className={`progress-fill tone-${tone}`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      )}
      {note && <p className="summary-card-note">{note}</p>}
    </article>
  );
}