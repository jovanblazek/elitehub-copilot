import * as Sentry from '@sentry/node'
import dayjs from 'dayjs'
import type { Client } from 'discord.js'
import type { EventSource } from 'eventsource'
import { getEliteHubVaultRealtimeSseUrl } from '../graphql/client'
import { cacheTickTime, fetchVaultTickTime } from '../utils'
import logger from '../utils/logger'
import { reportTick } from './reportTick'
import { GalaxyTickDetectedEventSchema } from './types'
import { openVaultEventSource } from './vaultEventSource'

const EVENT_TYPE = 'galaxyTickDetected'

let eventSource: EventSource | null = null

const handleGalaxyTick = async ({ client, data }: { client: Client; data: string }) => {
  try {
    const { startedAt } = GalaxyTickDetectedEventSchema.parse(JSON.parse(data))
    const tickTime = dayjs.utc(startedAt)
    logger.info(`[Galaxy Tick] Detected: ${startedAt}`)
    await cacheTickTime(tickTime)

    // Disable to prevent spam when hot reloading
    if (process.env.NODE_ENV === 'production') {
      await reportTick(client, tickTime)
    }
  } catch (error) {
    logger.error(error, '[Galaxy Tick] Failed to process the event')
    Sentry.captureException(error)
  }
}

/** Ticks from before the start are only cached. Channels hear about the ones Vault sends live. */
export const initGalaxyTick = async (client: Client) => {
  try {
    const tickTime = await fetchVaultTickTime()
    if (tickTime) {
      await cacheTickTime(tickTime)
    }

    eventSource = openVaultEventSource({
      url: getEliteHubVaultRealtimeSseUrl({ eventType: EVENT_TYPE }),
      connectionKey: EVENT_TYPE,
    })
    eventSource?.addEventListener('open', () => {
      logger.info(`[Vault SSE] Opened ${EVENT_TYPE} connection`)
    })
    eventSource?.addEventListener(EVENT_TYPE, (event) => {
      void handleGalaxyTick({ client, data: event.data as string })
    })
  } catch (error) {
    logger.error(error, '[Galaxy Tick] Failed to start')
    Sentry.captureException(error)
  }
}

export const shutdownGalaxyTick = () => {
  eventSource?.close()
  eventSource = null
}
