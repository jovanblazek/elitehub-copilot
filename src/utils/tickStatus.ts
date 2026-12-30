import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import utcPlugin from 'dayjs/plugin/utc'
import { countBy } from 'lodash'

dayjs.extend(utcPlugin)

/**
 * Systems do not tick at once. Most follow the galaxy tick within a few hours, but EliteHub Vault
 * history from December 2026 shows busy systems, such as Deciat and Shinrarta Dezhra, ticking 10 to
 * 12 hours after it.
 */
const TICK_WAVE_HOURS = 12
const TICK_INTERVAL_HOURS = 24

/** Ticks drift, so Vault gets some extra time before it counts as having missed one. */
const TICK_MAX_AGE_HOURS = 30

type TickPhase = 'wave' | 'settled' | 'nextDue'

export const getTickWaveEnd = (tickTime: Dayjs) => tickTime.add(TICK_WAVE_HOURS, 'hour')

export const getNextTickEstimate = (tickTime: Dayjs) => tickTime.add(TICK_INTERVAL_HOURS, 'hour')

export const isTickOverdue = ({ tickTime, now }: { tickTime: Dayjs; now: Dayjs }) =>
  now.diff(tickTime, 'hour', true) > TICK_MAX_AGE_HOURS

export const getTickPhase = ({ tickTime, now }: { tickTime: Dayjs; now: Dayjs }): TickPhase => {
  if (now.isBefore(getTickWaveEnd(tickTime))) {
    return 'wave'
  }
  return now.isBefore(getNextTickEstimate(tickTime)) ? 'settled' : 'nextDue'
}

/** `pending` data was seen during the tick wave, so the system may still tick. */
type SystemTickStatus = 'ticked' | 'pending' | 'outdated'

const SystemTickStatusEmojis = {
  ticked: '✅',
  pending: '⏳',
  outdated: '❌',
} as const satisfies Record<SystemTickStatus, string>

const MIN_FACTIONS_CHANGED_BY_TICK = 2

/** `lastUpdate` can come from another source than the change, so their times differ a little. */
const CLOCK_TOLERANCE_MINUTES = 1

/**
 * Vault moves the `updatedAt` of a faction only when its influence or states change, and factions
 * changed by the same visit share it. A tick changes several factions at once. Other changes, such
 * as a new state, almost always touch a single one.
 */
const findSystemTickTime = ({
  factionUpdateTimes,
  tickTime,
}: {
  factionUpdateTimes: string[]
  tickTime: Dayjs
}) =>
  Object.entries(countBy(factionUpdateTimes))
    .filter(([, factionCount]) => factionCount >= MIN_FACTIONS_CHANGED_BY_TICK)
    .map(([updatedAt]) => dayjs.utc(updatedAt))
    .filter((updatedAt) => !updatedAt.isBefore(tickTime))
    .toSorted((a, b) => a.diff(b))
    .at(0)

type SystemTickStatusInput = {
  lastUpdate: Dayjs
  tickTime: Dayjs
  factionUpdateTimes: string[]
}

export const getSystemTickStatus = ({
  lastUpdate,
  tickTime,
  factionUpdateTimes,
}: SystemTickStatusInput): SystemTickStatus => {
  if (lastUpdate.isBefore(tickTime)) {
    return 'outdated'
  }
  if (!lastUpdate.isBefore(getTickWaveEnd(tickTime))) {
    return 'ticked'
  }
  const systemTickTime = findSystemTickTime({ factionUpdateTimes, tickTime })
  const isTickIncluded =
    systemTickTime !== undefined &&
    !lastUpdate.isBefore(systemTickTime.subtract(CLOCK_TOLERANCE_MINUTES, 'minute'))
  return isTickIncluded ? 'ticked' : 'pending'
}

export const getSystemTickStatusEmoji = (input: SystemTickStatusInput) =>
  SystemTickStatusEmojis[getSystemTickStatus(input)]

type FactionStates = { nodes: Array<{ updatedAt: unknown } | null> }

export const getFactionUpdateTimes = ({ nodes }: FactionStates) =>
  nodes.flatMap((node) => (node ? [String(node.updatedAt)] : []))

export const getVaultSystemTickInfo = ({
  system,
  tickTime,
}: {
  system: { updatedAt: unknown; factionStates: FactionStates }
  tickTime: Dayjs
}) => {
  const lastUpdate = dayjs.utc(String(system.updatedAt))
  return {
    lastUpdate,
    tickStatusEmoji: getSystemTickStatusEmoji({
      lastUpdate,
      tickTime,
      factionUpdateTimes: getFactionUpdateTimes(system.factionStates),
    }),
  }
}
