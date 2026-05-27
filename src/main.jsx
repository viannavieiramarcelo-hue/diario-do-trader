import './assets/main.css'

import { createRoot } from 'react-dom/client'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import { initMonitoring } from './lib/monitoring'

function scheduleMonitoringInit() {
  const run = () => {
    initMonitoring().catch(() => {})
  }

  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(run, { timeout: 4000 })
    return
  }

  setTimeout(run, 1)
}

scheduleMonitoringInit()

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)
