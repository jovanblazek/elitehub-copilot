import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { bold } from 'discord.js'
import L from '../i18n/i18n-node'
import type { Locales } from '../i18n/i18n-types'
import { getNextTickEstimate, getTickPhase, getTickWaveEnd } from '../utils/tickStatus'
import { formatDateTime, formatRelativeTime } from '../utils/time'
import { createEmbed } from './baseEmbed'

export const createTickEmbed = ({ tickTime, locale }: { tickTime: Dayjs; locale: Locales }) => {
  const phase = getTickPhase({ tickTime, now: dayjs() })
  const waveEnd = getTickWaveEnd(tickTime)
  const nextTick = getNextTickEstimate(tickTime)

  return createEmbed({
    title: L[locale].tick.title(),
    description: [
      `${bold(formatDateTime(tickTime))} (${formatRelativeTime(tickTime)})`,
      L[locale].tick.phase[phase]({ waveEnd: formatRelativeTime(waveEnd) }),
      L[locale].tick.next({
        time: formatDateTime(nextTick),
        relativeTime: formatRelativeTime(nextTick),
      }),
    ].join('\n\n'),
  })
}
