import type {
  ButtonInteraction,
  CacheType,
  ChatInputCommandInteraction,
  MessageActionRowComponentBuilder,
  WebhookMessageEditOptions,
} from 'discord.js'
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags,
} from 'discord.js'
import L from '../i18n/i18n-node'
import type { Locales } from '../i18n/i18n-types'
import logger from '../utils/logger'

const BUTTON_INTERACTION_TIME = 20000
const ButtonNames = {
  YES: 'yes',
  NO: 'no',
}

const createConfirmationButtons = () =>
  new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
    new ButtonBuilder().setCustomId(ButtonNames.YES).setLabel('✔').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(ButtonNames.NO).setLabel('✘').setStyle(ButtonStyle.Danger)
  )

interface UseConfirmationProps {
  interaction: ChatInputCommandInteraction<CacheType>
  locale: Locales
  confirmation: WebhookMessageEditOptions
  onConfirm: (buttonInteraction: ButtonInteraction<CacheType>) => Promise<void>
  onCancel: (buttonInteraction: ButtonInteraction<CacheType>) => Promise<void>
}

export const useConfirmation = async ({
  interaction,
  locale,
  confirmation,
  onConfirm,
  onCancel,
}: UseConfirmationProps) => {
  const reply = await interaction.editReply({
    ...confirmation,
    components: [createConfirmationButtons()],
  })

  const collector = reply.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: BUTTON_INTERACTION_TIME,
  })

  const handleButton = async (buttonInteraction: ButtonInteraction<CacheType>) => {
    try {
      if (buttonInteraction.user.id === interaction.user.id) {
        if (buttonInteraction.customId === ButtonNames.YES) {
          await onConfirm(buttonInteraction)
        } else {
          await onCancel(buttonInteraction)
        }
      } else {
        await buttonInteraction.reply({
          content: L[locale].error.buttonsDisabled(),
          flags: MessageFlags.Ephemeral,
        })
      }
    } catch (error) {
      logger.error(error, '[Confirmation] Error while handling a button')
      await buttonInteraction.reply({
        content: L[locale].error.unknown(),
        flags: MessageFlags.Ephemeral,
      })
    }
  }

  const removeButtons = async () => {
    try {
      const { embeds } = await interaction.fetchReply()
      await interaction.editReply({
        embeds,
        components: [],
      })
    } catch (error) {
      logger.warn(error, '[Confirmation] Error while removing buttons')
    }
  }

  collector.on('collect', (buttonInteraction) => {
    void handleButton(buttonInteraction)
  })
  collector.on('end', () => {
    void removeButtons()
  })
}
