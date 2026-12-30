import { SlashCommandBuilder } from 'discord.js'
import { CommandNames, NearestSubcommands } from '../../constants'
import type { Command } from '../types'
import { PARAMS } from './constants'
import { nearestMaterialTraderHandler } from './materialTrader'
import { nearestTechBrokerHandler } from './techBroker'

const SubcommandHandlers = {
  [NearestSubcommands.broker]: nearestTechBrokerHandler,
  [NearestSubcommands.trader]: nearestMaterialTraderHandler,
}

const Nearest: Command = {
  builder: new SlashCommandBuilder()
    .setName(CommandNames.nearest)
    .setDescription('Get nearest tech brokers or material traders')
    .addSubcommand((subcommand) =>
      subcommand
        .setName(NearestSubcommands.broker)
        .setDescription('Get nearest tech brokers')
        .addStringOption((option) =>
          option.setName(PARAMS.system).setDescription('Your location').setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName(NearestSubcommands.trader)
        .setDescription('Get nearest material traders')
        .addStringOption((option) =>
          option.setName(PARAMS.system).setDescription('Your location').setRequired(true)
        )
    ),
  handler: async ({ interaction, context }) => {
    const subcommand = interaction.options.getSubcommand() as keyof typeof SubcommandHandlers
    await SubcommandHandlers[subcommand]({ interaction, context })
  },
}

export default Nearest
