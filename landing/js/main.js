const menuToggle = document.querySelector('.menu-toggle')
const navMobile = document.getElementById('nav-mobile')
const yearEl = document.getElementById('year')

if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear())
}

function setMenuOpen(isOpen) {
  if (!menuToggle || !navMobile) return

  menuToggle.setAttribute('aria-expanded', String(isOpen))
  menuToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu')
  navMobile.hidden = !isOpen
  navMobile.classList.toggle('is-open', isOpen)
}

menuToggle?.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true'
  setMenuOpen(!isOpen)
})

navMobile?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenuOpen(false))
})

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenuOpen(false)
})
