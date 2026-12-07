import { NavLink } from 'react-router-dom';
import Icon from '../common/Icon';

// "items" is the menu to show (students and admins get different menus).
export default function Sidebar({ items, isOpen, onClose }) {
  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'is-visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'is-open' : ''}`}>
      <div className="sidebar-brand"></div>

  <nav aria-label="Main navigation">
          {items.map((item) => (
            <NavLink
              key={item.id}
              to={`/${item.id}`}
              className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
              onClick={onClose} // closes the drawer on mobile
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}