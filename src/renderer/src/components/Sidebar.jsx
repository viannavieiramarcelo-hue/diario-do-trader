import { NavLink } from 'react-router-dom'
import * as Icons from './Icons'
import './Sidebar.css'

const Sidebar = () => {
  return (
    <aside className="sidebar">
      {/* Diário */}
      <NavLink to="/" className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}>
        <Icons.Book width="24" height="24" />
      </NavLink>

      {/* Estatísticas */}
      <NavLink to="/stats" className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}>
        <Icons.BarChart width="24" height="24" />
      </NavLink>

      {/* IRPF / Controle Fiscal */}
      <NavLink to="/taxes" className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}>
        <Icons.FileText width="24" height="24" />
      </NavLink>

      {/* Configurações */}
      <NavLink
        to="/settings"
        className={({ isActive }) => `sidebar-item settings-item ${isActive ? 'active' : ''}`}
      >
        <Icons.Settings width="24" height="24" />
      </NavLink>
    </aside>
  )
}

export default Sidebar
