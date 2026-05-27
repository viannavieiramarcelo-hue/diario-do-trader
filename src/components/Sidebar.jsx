import { NavLink } from 'react-router-dom'
import { BarChart3, BookOpen, FileText, Settings } from 'lucide-react'
import './Sidebar.css'

const ROUTE_PREFETCH = {
  '/': () => import('../pages/DiaryPage'),
  '/stats': () => import('../pages/StatsPage'),
  '/taxes': () => import('../pages/TaxesPage'),
  '/settings': () => import('../pages/SettingsPage')
}

function prefetchRoute(path) {
  ROUTE_PREFETCH[path]?.()
}

const NAV_ITEMS = [
  {
    to: '/',
    end: true,
    label: 'Diário',
    title: 'Diário — registar e rever operações',
    icon: BookOpen
  },
  {
    to: '/stats',
    label: 'Performance',
    title: 'Performance — métricas, curva e consistência',
    icon: BarChart3
  },
  {
    to: '/taxes',
    label: 'IRPF',
    title: 'IRPF — DARF e controle fiscal',
    icon: FileText
  },
  {
    to: '/settings',
    label: 'Ajustes',
    title: 'Ajustes — backup, dados e preferências',
    icon: Settings,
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
          onMouseEnter={() => prefetchRoute(to)}
          onFocus={() => prefetchRoute(to)}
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
