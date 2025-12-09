import './SettingsPage.css'

function SettingsPage() {
  return (
    <div className="page-container">
      <div className="placeholder-content">
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="settings-icon"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v6m0 6v6m-5.5-12.5l4.5 4.5m0 6l-4.5 4.5m12-16l-4.5 4.5m0 6l4.5 4.5" />
        </svg>
        <h2>Configurações</h2>
        <p>Em breve você poderá personalizar as configurações do aplicativo.</p>
      </div>
    </div>
  )
}

export default SettingsPage
