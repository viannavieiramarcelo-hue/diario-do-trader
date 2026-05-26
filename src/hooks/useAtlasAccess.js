import { useCallback, useEffect, useState } from 'react'

import { hasGeminiApiKey } from '../services/atlasCredentialsService'

/**
 * Indica se o usuário configurou BYOK Gemini (pré-requisito do ATLAS no MVP).
 */
export function useAtlasAccess() {
  const [isAtlasConfigured, setIsAtlasConfigured] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  const refreshAtlasAccess = useCallback(async () => {
    setIsChecking(true)
    try {
      const res = await hasGeminiApiKey()
      setIsAtlasConfigured(Boolean(res?.success && res.data))
    } catch {
      setIsAtlasConfigured(false)
    } finally {
      setIsChecking(false)
    }
  }, [])

  useEffect(() => {
    void refreshAtlasAccess()
  }, [refreshAtlasAccess])

  return {
    isAtlasConfigured,
    isCheckingAtlasAccess: isChecking,
    refreshAtlasAccess
  }
}
