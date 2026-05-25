import './assets/main.css'

import { installWebApiStub } from './bootstrap/installWebApiStub'
import { createRoot } from 'react-dom/client'

installWebApiStub()
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)
