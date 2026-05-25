import PropTypes from 'prop-types'
import { BrowserRouter, HashRouter } from 'react-router-dom'

import { isWebRuntime } from '../services/runtime'

/**
 * Web → BrowserRouter (URLs limpas, auth Supabase).
 * Electron → HashRouter (file:// / empacotado).
 */
export default function AppRouter({ children }) {
  if (isWebRuntime()) {
    return <BrowserRouter>{children}</BrowserRouter>
  }

  return <HashRouter>{children}</HashRouter>
}

AppRouter.propTypes = {
  children: PropTypes.node.isRequired
}
