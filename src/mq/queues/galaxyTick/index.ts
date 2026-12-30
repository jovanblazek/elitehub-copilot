import * as Sentry from '@sentry/node'
import { Queue, Worker } from 'bullmq'
import dayjs from 'dayjs'
import type { Client } from 'discord.js'
import { cacheTickTime, fetchVaultTickTime, getCachedTickTime } from '../../../utils'
import { getGalaxyTickUpdate } from '../../../utils/galaxyTickUpdate'
import logger from '../../../utils/logger'
import { Redis } from '../../../utils/redis'
import { QueueNames } from '../../constants'
import { reportTick } from './reportTick'

const SYNC_JOB_NAME = 'syncGalaxyTick'
const SYNC_INTERVAL_MS = 1000 * 60 * 5

const GalaxyTickQueue = new Queue(QueueNames.galaxyTick, {
  connection: Redis,
  defaultJobOptions: { removeOnComplete: true, removeOnFail: 100 },
})

export const requestGalaxyTickSync = async () => {
  try {
    await GalaxyTickQueue.add(SYNC_JOB_NAME, {})
  } catch (error) {
    logger.error(error, '[Galaxy Tick] Failed to request a sync')
    Sentry.captureException(error)
  }
}

/** The timer covers missed SSE events. */
export const scheduleGalaxyTickSync = async () => {
  try {
    await GalaxyTickQueue.upsertJobScheduler(
      SYNC_JOB_NAME,
      { every: SYNC_INTERVAL_MS },
      { name: SYNC_JOB_NAME }
    )
  } catch (error) {
    logger.error(error, '[Galaxy Tick] Failed to schedule the sync')
    Sentry.captureException(error)
  }
  await requestGalaxyTickSync()
}

const syncGalaxyTick = async (client: Client) => {
  // Channels are unknown until the client is ready, so the report would be lost.
  if (!client.isReady()) {
    return
  }

  const tickTime = await fetchVaultTickTime()
  if (!tickTime) {
    return
  }

  const update = getGalaxyTickUpdate({
    cachedTickTime: await getCachedTickTime(),
    tickTime,
    now: dayjs(),
  })
  if (update === 'ignore') {
    return
  }

  logger.info(`[Galaxy Tick] ${update}: ${tickTime.toISOString()}`)
  await cacheTickTime(tickTime)

  // Disable to prevent spam when hot reloading
  if (update === 'saveAndReport' && process.env.NODE_ENV === 'production') {
    await reportTick(client, tickTime)
  }
}

/** Runs one job at a time, so two syncs can not report the same tick. */
export const CreateGalaxyTickWorker = ({ client }: { client: Client }) =>
  new Worker(
    QueueNames.galaxyTick,
    async () => {
      try {
        await syncGalaxyTick(client)
      } catch (error) {
        Sentry.captureException(error)
        throw error
      }
    },
    { connection: Redis, concurrency: 1 }
  )
