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

const MAIN_NAV = [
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
  }
]

const SETTINGS_NAV = {
  to: '/settings',
  label: 'Ajustes',
  title: 'Ajustes — dados, preferências e conta',
  icon: Settings
}

function SidebarLink({ to, end, label, title, icon: Icon }) {
  return (
    <NavLink
      to={to}
      end={end}
      title={title}
      onMouseEnter={() => prefetchRoute(to)}
      onFocus={() => prefetchRoute(to)}
      className={({ isActive }) => `sidebar-item${isActive ? ' is-active' : ''}`}
    >
      <span className="sidebar-item__icon" aria-hidden="true">
        <Icon size={20} strokeWidth={1.85} />
      </span>
      <span className="sidebar-item__label">{label}</span>
    </NavLink>
  )
}

const Sidebar = () => {
  return (
    <aside className="sidebar" aria-label="Navegação principal">
      <nav className="sidebar__nav" aria-label="Aplicativo">
        {MAIN_NAV.map((item) => (
          <SidebarLink key={item.to} {...item} />
        ))}
      </nav>

      <div className="sidebar__divider" role="presentation" />

      <nav className="sidebar__footer" aria-label="Preferências">
        <SidebarLink {...SETTINGS_NAV} />
      </nav>
    </aside>
  )
}

export default Sidebar
