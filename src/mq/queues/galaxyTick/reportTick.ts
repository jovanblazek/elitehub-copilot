import * as Sentry from '@sentry/node'
import type { Dayjs } from 'dayjs'
import { ChannelType, type Client } from 'discord.js'
import { createTickEmbed } from '../../../embeds'
import { baseLocale, isLocale } from '../../../i18n/i18n-util'
import { Prisma } from '../../../utils'
import logger from '../../../utils/logger'

export const reportTick = async (client: Client, tickTime: Dayjs) => {
  try {
    const guilds = await Prisma.guild.findMany({
      where: {
        tickReportChannelId: {
          not: null,
        },
      },
    })
    logger.info({ guildIds: guilds.map(({ id }) => id) }, '[Galaxy Tick] Reporting tick to guilds')
    // This might be an issue later on when many channels are subscribed to the tick
    await Promise.allSettled(
      guilds.map(async ({ tickReportChannelId, language }) => {
        if (tickReportChannelId) {
          const locale = isLocale(language) ? language : baseLocale
          const channel = client.channels.cache.get(tickReportChannelId)
          if (
            !channel ||
            !(
              channel.type === ChannelType.GuildAnnouncement ||
              channel.type === ChannelType.GuildText
            )
          ) {
            return
          }
          await channel.send({
            embeds: [createTickEmbed({ tickTime, locale })],
          })
        }
      })
    )
  } catch (error) {
    logger.error(error, '[Galaxy Tick] Error reporting tick')
    Sentry.captureException(error)
  }
}
