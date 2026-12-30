import got from 'got'
import type { GetCreditsResponse, GetSystemResponse } from '../types/edsm'
import { decrypt } from './encryption'
import logger from './logger'

const CREDITS_URL = 'https://www.edsm.net/api-commander-v1/get-credits'
const SYSTEM_URL = 'https://www.edsm.net/api-v1/system'
const SYSTEM_TIMEOUT_MS = 5000

export const fetchCommanderCredits = (commanderName: string, apiKey: string | null) => {
  try {
    if (!apiKey) {
      return null
    }
    return got(CREDITS_URL, {
      searchParams: {
        commanderName,
        apiKey: decrypt(apiKey),
      },
    }).json<GetCreditsResponse>()
  } catch (error) {
    logger.warn(error, `[EDSM] Error fetching EDSM credits for ${commanderName}`)
    return null
  }
}

export const fetchSystemCoords = async (systemName: string) => {
  const system = await got(SYSTEM_URL, {
    searchParams: { systemName, showCoordinates: 1 },
    timeout: SYSTEM_TIMEOUT_MS,
  }).json<GetSystemResponse>()

  return Array.isArray(system) ? null : (system.coords ?? null)
}
