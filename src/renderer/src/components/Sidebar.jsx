import { NavLink } from 'react-router-dom'
import * as Icons from './Icons'
import './Sidebar.css'

const NAV_ITEMS = [
  {
    to: '/',
    end: true,
    label: 'Diário',
    title: 'Diário — registar e rever operações',
    icon: Icons.Book
  },
  {
    to: '/stats',
    label: 'Performance',
    title: 'Performance — métricas, curva e consistência',
    icon: Icons.BarChart
  },
  {
    to: '/taxes',
    label: 'IRPF',
    title: 'IRPF — DARF e controle fiscal',
    icon: Icons.FileText
  },
  {
    to: '/settings',
    label: 'Ajustes',
    title: 'Ajustes — backup, dados e preferências',
    icon: Icons.Settings,
    className: 'settings-item'
  }
]

const Sidebar = () => {
  return (
    <aside className="sidebar" aria-label="Navegação principal">
      {NAV_ITEMS.map(({ to, end, label, title, icon: Icon, className = '' }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          title={title}
          className={({ isActive }) =>
            ['sidebar-item', isActive ? 'active' : null, className || null]
              .filter(Boolean)
              .join(' ')
          }
        >
          <span className="sidebar-icon-wrap" aria-hidden="true">
            <Icon width="22" height="22" />
          </span>
          <span className="sidebar-label">{label}</span>
        </NavLink>
      ))}
    </aside>
  )
}

export default Sidebar
