import { useEffect, useId, useState } from 'react'
import PropTypes from 'prop-types'
import { api } from '../services/apiClient'

/**
 * Input de Setup com autocomplete baseado nos setups já registrados pelo
 * trader (ordenados por frequência). Usa <datalist> nativo — sem dropdowns
 * customizados — para manter o teclado/A11y do navegador.
 *
 * Carrega lazy: só pede a lista quando o input ganha foco pela primeira vez.
 */
export default function SetupAutocomplete({
  name = 'setup',
  value,
  onChange,
  onBlur,
  placeholder = 'Ex: Pullback na Média',
  maxLength = 80
}) {
  const listId = useId().replace(/:/g, '') + '-setups'
  const [options, setOptions] = useState([])
  const [hasLoaded, setHasLoaded] = useState(false)

  const loadOptions = async () => {
    if (hasLoaded) return
    setHasLoaded(true)
    try {
      const distinctRes = await api.getDistinctSetups()
      const distinct =
        distinctRes?.success && Array.isArray(distinctRes.data) ? distinctRes.data : []

      setOptions(
        distinct
          .map((opt) => ({
            value: String(opt?.value ?? '').trim(),
            count: opt?.count ?? 0
          }))
          .filter((opt) => opt.value)
      )
    } catch {
      // Falha silenciosa: o input continua funcionando como texto livre
    }
  }

  // Recarrega quando o componente é re-montado (ex.: novo trade após salvar)
  useEffect(() => {
    return () => {
      setHasLoaded(false)
    }
  }, [])

  return (
    <>
      <input
        name={name}
        value={value || ''}
        onChange={onChange}
        onBlur={onBlur}
        onFocus={loadOptions}
        placeholder={placeholder}
        maxLength={maxLength}
        list={listId}
        autoComplete="off"
        spellCheck={false}
      />
      <datalist id={listId}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.count > 1 ? `usado ${opt.count}x` : ''}
          </option>
        ))}
      </datalist>
    </>
  )
}

SetupAutocomplete.propTypes = {
  name: PropTypes.string,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  onBlur: PropTypes.func,
  placeholder: PropTypes.string,
  maxLength: PropTypes.number
}
