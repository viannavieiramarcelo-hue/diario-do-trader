import { useCallback, useState } from 'react'

import {
  resetPregaoFiscalAuto,
  setPregaoFiscalCustos,
  setPregaoFiscalManual
} from '../services/pregaoFiscalClient'
import { useToast } from '../components/Toast'

/**
 * Mutações do pregão fiscal: IRRF manual/automático (DayIrrfChip)
 * e custos do dia (DayCostsChip).
 */
export function usePregaoFiscalMutations({ dateKey, onUpdated }) {
  const toast = useToast()
  const [saving, setSaving] = useState(false)

  const setManual = useCallback(
    async (irrfValue) => {
      setSaving(true)
      try {
        const res = await setPregaoFiscalManual(dateKey, irrfValue)
        if (res?.success) {
          await onUpdated?.(res.data)
          toast.success('IRRF manual salvo para o pregão.')
          return true
        }
        toast.error(res?.message || 'Não foi possível salvar o IRRF manual.')
        return false
      } catch (err) {
        toast.error(err?.message || 'Erro ao salvar o IRRF manual.')
        return false
      } finally {
        setSaving(false)
      }
    },
    [dateKey, onUpdated, toast]
  )

  const setCustos = useCallback(
    async (custosValue) => {
      setSaving(true)
      try {
        const res = await setPregaoFiscalCustos(dateKey, custosValue)
        if (res?.success) {
          await onUpdated?.(res.data)
          toast.success('Custos do pregão salvos.')
          return true
        }
        toast.error(res?.message || 'Não foi possível salvar os custos do pregão.')
        return false
      } catch (err) {
        toast.error(err?.message || 'Erro ao salvar os custos do pregão.')
        return false
      } finally {
        setSaving(false)
      }
    },
    [dateKey, onUpdated, toast]
  )

  const resetAuto = useCallback(async () => {
    setSaving(true)
    try {
      const res = await resetPregaoFiscalAuto(dateKey)
      if (res?.success) {
        await onUpdated?.(res.data)
        toast.success('IRRF voltou ao cálculo automático.')
        return true
      }
      toast.error(res?.message || 'Não foi possível restaurar o IRRF automático.')
      return false
    } catch (err) {
      toast.error(err?.message || 'Erro ao restaurar o IRRF automático.')
      return false
    } finally {
      setSaving(false)
    }
  }, [dateKey, onUpdated, toast])

  return { saving, setManual, setCustos, resetAuto }
}
