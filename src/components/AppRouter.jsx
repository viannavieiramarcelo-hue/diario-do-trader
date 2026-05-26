import PropTypes from 'prop-types'
import { BrowserRouter } from 'react-router-dom'

/** Roteamento web com URLs limpas (auth Supabase). */
export default function AppRouter({ children }) {
  return <BrowserRouter>{children}</BrowserRouter>
}

AppRouter.propTypes = {
  children: PropTypes.node.isRequired
}
