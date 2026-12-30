import { SlashCommandBuilder } from 'discord.js'
import { CommandNames } from '../constants'
import { createTickEmbed } from '../embeds'
import { getTickTime } from '../utils'
import type { Command } from './types'

const TickCommand: Command = {
  builder: new SlashCommandBuilder()
    .setName(CommandNames.tick)
    .setDescription('Get latest tick time'),
  handler: async ({ interaction, context: { locale } }) => {
    await interaction.deferReply()

    const tickTime = await getTickTime({ locale })

    await interaction.editReply({ embeds: [createTickEmbed({ tickTime, locale })] })
  },
}

export default TickCommand
