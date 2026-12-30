import type { Dayjs } from 'dayjs'
import { time, TimestampStyles } from 'discord.js'

/**
 * Discord renders these in the timezone and language of each reader. They do not work in embed
 * titles, footers, author names and field names.
 */
export const formatDateTime = (date: Dayjs) => time(date.unix(), TimestampStyles.LongDateShortTime)

export const formatRelativeTime = (date: Dayjs) => time(date.unix(), TimestampStyles.RelativeTime)
