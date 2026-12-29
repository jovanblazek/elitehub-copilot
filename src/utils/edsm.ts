import got from 'got'
import type { GetCreditsResponse } from '../types/edsm'
import { decrypt } from './encryption'
import logger from './logger'

const CREDITS_URL = 'https://www.edsm.net/api-commander-v1/get-credits'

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
