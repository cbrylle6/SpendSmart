import { useEffect, useState } from 'react';

const pad = (value) => String(value).padStart(2, '0');

// A small digital clock for the bottom of the sidebar. It updates every second.
export default function SidebarClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const date = now.toLocaleDateString('en-PH', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="sidebar-clock" aria-label="Current time">
      <div className="clock-time">
        <span>{pad(now.getHours())}</span>
        <i>:</i>
        <span>{pad(now.getMinutes())}</span>
        <small>{pad(now.getSeconds())}</small>
      </div>
      <div className="clock-date">{date}</div>
    </div>
  );
}