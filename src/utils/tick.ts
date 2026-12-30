import * as Sentry from '@sentry/node'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import utcPlugin from 'dayjs/plugin/utc'
import got from 'got'
import { TickFetchError } from '../classes'
import { RedisKeys } from '../constants'
import { createEliteHubVaultClient } from '../graphql/client'
import { LatestGalaxyTickDocument } from '../graphql/generated/graphql'
import type { Locales } from '../i18n/i18n-types'
import logger from './logger'
import { Redis } from './redis'
import { isTickOverdue } from './tickStatus'

dayjs.extend(utcPlugin)

const INFOMANCER_TICK_URL = 'http://tick.infomancer.uk/galtick.json'
const INFOMANCER_TIMEOUT_MS = 5000
const INFOMANCER_CACHE_SECONDS = 60 * 10

const parseTickTime = (value: string | null | undefined) => {
  const tickTime = value ? dayjs.utc(value) : null
  return tickTime?.isValid() ? tickTime : null
}

export const fetchVaultTickTime = async () => {
  try {
    const { galaxyTicks } = await createEliteHubVaultClient().request(LatestGalaxyTickDocument)
    const tick = galaxyTicks?.nodes[0]
    return tick ? parseTickTime(String(tick.startedAt)) : null
  } catch (error) {
    logger.error(error, '[Tick] Error while fetching tick time from EliteHub Vault')
    Sentry.captureException(error)
    return null
  }
}

const fetchInfomancerTickTime = async () => {
  try {
    const response = await got(INFOMANCER_TICK_URL, { timeout: INFOMANCER_TIMEOUT_MS }).json<{
      lastGalaxyTick?: string
    }>()
    return parseTickTime(response.lastGalaxyTick)
  } catch (error) {
    logger.error(error, '[Tick] Error while fetching tick time from Infomancer')
    Sentry.captureException(error)
    return null
  }
}

const getCachedTickTime = async () => parseTickTime(await Redis.get(RedisKeys.galaxyTickTime))

export const cacheTickTime = async (tickTime: Dayjs) => {
  await Redis.set(RedisKeys.galaxyTickTime, tickTime.toISOString())
}

const getInfomancerTickTime = async () => {
  const cachedTickTime = parseTickTime(await Redis.get(RedisKeys.infomancerTickTime))
  if (cachedTickTime) {
    return cachedTickTime
  }

  const tickTime = await fetchInfomancerTickTime()
  if (tickTime) {
    await Redis.setex(
      RedisKeys.infomancerTickTime,
      INFOMANCER_CACHE_SECONDS,
      tickTime.toISOString()
    )
  }
  return tickTime
}

/** Infomancer is a last resort for when Vault has no recent tick. */
export const getTickTime = async ({ locale }: { locale: Locales }): Promise<Dayjs> => {
  const vaultTickTime = await getCachedTickTime()
  if (vaultTickTime && !isTickOverdue({ tickTime: vaultTickTime, now: dayjs() })) {
    return vaultTickTime
  }

  const infomancerTickTime = await getInfomancerTickTime()
  if (infomancerTickTime && (!vaultTickTime || infomancerTickTime.isAfter(vaultTickTime))) {
    return infomancerTickTime
  }
  if (vaultTickTime) {
    return vaultTickTime
  }

  throw new TickFetchError({ locale })
}
