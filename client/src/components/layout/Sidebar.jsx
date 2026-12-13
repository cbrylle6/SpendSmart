import { NavLink } from 'react-router-dom';
import Icon from '../common/Icon';
import SidebarClock from './SidebarClock';
//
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

        <SidebarClock />
      </aside>
    </>
  );
}