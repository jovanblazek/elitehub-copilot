import * as Sentry from '@sentry/node'
import { type CacheType, type CommandInteraction, MessageFlags } from 'discord.js'
import { DataParseError, InteractionError, SystemNotFoundError, TickFetchError } from '../classes'
import L from '../i18n/i18n-node'
import logger from './logger'

const replyToError = async (interaction: CommandInteraction<CacheType>, message: string) => {
  if (interaction.deferred) {
    await interaction.editReply({
      content: message,
    })
  } else {
    await interaction.reply({
      content: message,
      flags: MessageFlags.Ephemeral,
    })
  }
}

export const errorHandler = async (
  error: unknown,
  interaction: CommandInteraction<CacheType>,
  commandName: string
) => {
  if (error instanceof SystemNotFoundError) {
    logger.info('[Command] System not found error')
    await replyToError(interaction, error.message)
  } else if (error instanceof DataParseError) {
    logger.info('[Command] Data parse error')
    await replyToError(interaction, error.message)
  } else if (error instanceof TickFetchError) {
    logger.info('[Command] Tick fetch error')
    await replyToError(interaction, error.message)
  } else if (error instanceof InteractionError) {
    logger.info('[Command] Interaction error')
    await replyToError(interaction, error.message)
  } else {
    logger.error(error, `[Command] Error while handling command: ${commandName}`)
    await replyToError(interaction, L.en.error.unknown())
    Sentry.captureException(error)
  }
}
