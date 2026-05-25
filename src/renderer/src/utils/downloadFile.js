/**
 * Dispara download de um objeto JSON no navegador.
 * @param {string} filename
 * @param {unknown} data
 */
export function downloadJsonFile(filename, data) {
  if (typeof document === 'undefined') {
    throw new Error('Download indisponível fora do navegador.')
  }

  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  URL.revokeObjectURL(url)
}
