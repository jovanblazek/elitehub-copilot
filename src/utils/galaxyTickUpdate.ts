import type { Dayjs } from 'dayjs'
import { getTickPhase } from './tickStatus'

/** EliteHub Vault never records two ticks closer than this. */
const MIN_HOURS_BETWEEN_TICKS = 12

/** Ticks drift, so Vault gets some extra time before it counts as having missed one. */
const TICK_MAX_AGE_HOURS = 30

export const isTickOverdue = ({ tickTime, now }: { tickTime: Dayjs; now: Dayjs }) =>
  now.diff(tickTime, 'hour', true) > TICK_MAX_AGE_HOURS

export type GalaxyTickUpdate = 'ignore' | 'save' | 'saveAndReport'

/** Times that are close together are one tick, which must be reported only once. */
export const getGalaxyTickUpdate = ({
  cachedTickTime,
  tickTime,
  now,
}: {
  cachedTickTime: Dayjs | null
  tickTime: Dayjs
  now: Dayjs
}): GalaxyTickUpdate => {
  if (!cachedTickTime) {
    return 'save'
  }

  const hoursSinceCachedTick = tickTime.diff(cachedTickTime, 'hour', true)
  if (hoursSinceCachedTick >= MIN_HOURS_BETWEEN_TICKS) {
    return getTickPhase({ tickTime, now }) === 'wave' ? 'saveAndReport' : 'save'
  }

  const isCorrection = hoursSinceCachedTick !== 0 && hoursSinceCachedTick > -MIN_HOURS_BETWEEN_TICKS
  return isCorrection ? 'save' : 'ignore'
}
